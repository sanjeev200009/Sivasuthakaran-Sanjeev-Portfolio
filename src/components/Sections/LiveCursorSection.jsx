import React, { useEffect, useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import "./live-cursor.css";

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin, useGSAP);

const TEXT =
  "Every great product starts as a rough idea, shaped together on one live canvas where designers, founders and engineers refine each detail until it is ready to ship.";

// word = which word of TEXT gets the mark; from / to = where the cursor enters and
// leaves, as a fraction of the stage.
const CURSORS = [
  { name: "Designer", color: "#f2483c", word: 0, mark: "select", from: [0.08, -0.12], to: [-0.1, 0.3] },
  { name: "Founder", color: "#4263f5", word: 3, mark: "underline", from: [0.42, -0.12], to: [0.6, -0.15] },
  { name: "Engineer", color: "#16c784", word: 8, mark: "highlight", from: [0.78, -0.12], to: [-0.1, 0.8] },
  { name: "Product", color: "#9b3df5", word: 19, mark: "ring", from: [1.08, 0.5], to: [1.1, 0.15] },
  { name: "Client", color: "#e0306f", word: 27, mark: "comment", from: [0.25, 1.12], to: [0.8, 1.15], note: "Ship it!" },
];

// Per mark: [hidden state, drawn state].
const MARKS = {
  select: [{ autoAlpha: 0, scale: 0.7 }, { autoAlpha: 1, scale: 1, duration: 0.55, ease: "back.out(2)" }],
  underline: [{ scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: "power3.out" }],
  highlight: [{ scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: "power3.out" }],
  ring: [{ strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut" }],
  comment: [{ autoAlpha: 0, scale: 0 }, { autoAlpha: 1, scale: 1, duration: 0.55, ease: "back.out(2.5)" }],
};

const STAGGER = 0.28;
const FLIGHT = 1.8;
const HOLD = 3.6;

// A curved path from a to b; the cursor and its dotted trail share it.
const arc = (a, b) =>
  `M${a} Q${a[0] + (b[0] - a[0]) * 0.1},${a[1] + (b[1] - a[1]) * 0.8} ${b}`;

function MarkEl({ type }) {
  if (type === "select") return <span className="lc-mark lc-select"><i /><i /><i /><i /></span>;
  if (type === "ring") return <svg className="lc-mark lc-ring"><ellipse pathLength="1" /></svg>;
  if (type === "comment") return null; // the comment bubble rides on the cursor
  return <span className={`lc-mark lc-${type}`} />;
}

export default function LiveCursorSection() {
  const root = useRef(null);
  // Bumped when fonts land or the width changes, so positions are measured again.
  const [layout, setLayout] = useState(0);

  useEffect(() => {
    let width = window.innerWidth;
    let timer;
    const bump = () => setLayout((n) => n + 1);
    const onResize = () => {
      if (window.innerWidth === width) return; // phone address bar changes height only
      width = window.innerWidth;
      clearTimeout(timer);
      timer = setTimeout(bump, 200);
    };
    document.fonts.ready.then(bump);
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const words = q(".lc-word");

      // The ring is sized in real pixels so its stroke can be drawn smoothly.
      q(".lc-ring").forEach((svg) => {
        const w = svg.parentElement.offsetWidth + 28;
        const h = svg.parentElement.offsetHeight;
        const set = (el, attrs) => Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
        set(svg, { width: w, height: h });
        set(svg.firstChild, { cx: w / 2, cy: h / 2, rx: w / 2 - 1, ry: h * 0.4 });
      });

      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const box = q(".lc-stage")[0].getBoundingClientRect();
        const cursors = q(".lc-cursor");
        const trails = q(".lc-trail path");
        const lastLand = (CURSORS.length - 1) * STAGGER + FLIGHT;

        const loop = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.9 });

        CURSORS.forEach((c, i) => {
          const word = words[c.word];
          const cursor = cursors[i];
          const trail = trails[i];
          const target =
            c.mark === "comment" ? cursor.querySelector(".lc-note")
              : c.mark === "ring" ? word.querySelector("ellipse")
                : word.querySelector(".lc-mark");
          const [hidden, drawn] = MARKS[c.mark];

          const r = word.getBoundingClientRect();
          const start = [c.from[0] * box.width, c.from[1] * box.height];
          const end = [
            // Kept 110px off the right edge so the name badge is never clipped.
            Math.min(r.left - box.left + r.width * 0.85, box.width - 110),
            r.top - box.top + r.height * (c.mark === "comment" ? 1.05 : 0.8),
          ];
          const flyIn = arc(start, end);
          const flyOut = arc(end, [c.to[0] * box.width, c.to[1] * box.height]);

          trail.setAttribute("d", flyIn);
          gsap.set(cursor, { x: start[0], y: start[1], autoAlpha: 0 });
          gsap.set(trail, { autoAlpha: 0, strokeDashoffset: 0 });
          gsap.set(target, hidden);

          const at = i * STAGGER;
          const land = at + FLIGHT;
          const out = lastLand + HOLD + i * 0.14;

          loop
            // fly in along the curve, dots flowing down the trail
            .to(cursor, { autoAlpha: 1, duration: 0.4 }, at)
            .to(cursor, { motionPath: flyIn, duration: FLIGHT, ease: "power3.inOut" }, at)
            .to(trail, { autoAlpha: 0.55, duration: 0.6 }, at)
            .to(trail, { strokeDashoffset: -48, duration: FLIGHT + 0.5, ease: "none" }, at)
            .to(trail, { autoAlpha: 0, duration: 0.7 }, land - 0.2)
            // click
            .to(cursor.querySelector(".lc-arrow"), { scale: 0.78, duration: 0.11, yoyo: true, repeat: 1 }, land)
            .fromTo(
              cursor.querySelector(".lc-ripple"),
              { scale: 0, autoAlpha: 0.9 },
              { scale: 1.8, autoAlpha: 0, duration: 0.9, ease: "power2.out", immediateRender: false },
              land,
            )
            // mark the word
            .to(target, drawn, land + 0.05)
            // leave
            .to(target, { ...hidden, duration: 0.45, ease: "power2.in" }, out)
            .to(cursor, { motionPath: flyOut, duration: 1.4, ease: "power2.in" }, out + 0.1)
            .to(cursor, { autoAlpha: 0, duration: 0.4 }, out + 1.1);

          if (c.mark !== "comment") {
            loop.to(word, { scale: 1.1, duration: 0.2, ease: "power2.out", yoyo: true, repeat: 1 }, land);
          }
          if (c.mark === "select") {
            loop
              .to(word, { rotation: -4, duration: 0.55, ease: "back.out(2)" }, land + 0.05)
              .to(word, { rotation: 0, duration: 0.45, ease: "power2.inOut" }, out);
          }
          if (c.mark === "ring") {
            loop
              .to(word, { "--lc-tint": 1, duration: 0.5 }, land + 0.2)
              .to(word, { "--lc-tint": 0, duration: 0.45 }, out);
          }
        });

        // The words rise out of a blur, one after another; then the cursors arrive.
        gsap.set(words, { autoAlpha: 0, yPercent: 70, filter: "blur(12px)" });
        const reveal = gsap
          .timeline({ paused: true, onComplete: () => loop.restart() })
          .to(words, {
            autoAlpha: 1,
            yPercent: 0,
            filter: "blur(0px)",
            duration: 1,
            ease: "power3.out",
            stagger: 0.04,
          });

        // Each cursor keeps drifting on its own, so none of them ever sits still.
        const drift = q(".lc-float").map((el) =>
          gsap.to(el, {
            x: "random(-9, 9)",
            y: "random(-11, 11)",
            duration: gsap.utils.random(1.8, 3),
            ease: "sine.inOut",
            repeat: -1,
            repeatRefresh: true,
            paused: true,
          }),
        );
        const run = (on) => drift.forEach((t) => t.paused(!on));

        ScrollTrigger.create({
          trigger: root.current,
          start: "top 35%",
          end: "bottom 25%",
          onEnter: () => { run(true); reveal.restart(); },
          onEnterBack: () => { run(true); (reveal.progress() === 1 ? loop : reveal).play(); },
          onLeave: () => { run(false); loop.pause(); },
          onLeaveBack: () => { run(false); loop.pause(0); reveal.pause(0); },
        });
      });
    },
    { scope: root, dependencies: [layout], revertOnUpdate: true },
  );

  return (
    <section ref={root} className="lc-section" aria-label="How we build together">
      <div className="lc-stage">
        <p className="lc-text">
          {TEXT.split(" ").map((word, i) => {
            const cursor = CURSORS.find((c) => c.word === i);
            return (
              <React.Fragment key={i}>
                <span className="lc-word" style={cursor && { "--lc": cursor.color }}>
                  {cursor && <MarkEl type={cursor.mark} />}
                  <span className="lc-label">{word}</span>
                </span>{" "}
              </React.Fragment>
            );
          })}
        </p>

        <div className="lc-layer" aria-hidden="true">
          <svg className="lc-trail">
            {CURSORS.map((c) => <path key={c.name} stroke={c.color} />)}
          </svg>
          {CURSORS.map((c) => (
            <div key={c.name} className="lc-cursor" style={{ "--lc": c.color }}>
              <div className="lc-float">
                <i className="lc-ripple" />
                <svg className="lc-arrow" width="18" height="18" viewBox="0 0 18 18">
                  <path d="M1 1l6 16 2.5-6.5L16 8z" fill={c.color} />
                </svg>
                <span className="lc-badge">{c.name}</span>
                {c.note && <span className="lc-note">{c.note}</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
