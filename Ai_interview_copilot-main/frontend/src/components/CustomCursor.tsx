import { useEffect, useRef } from "react";

export function CustomCursor() {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let ox = mx;
    let oy = my;
    let raf = 0;

    const onMove = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;
      if (innerRef.current) {
        innerRef.current.style.left = mx + "px";
        innerRef.current.style.top = my + "px";
      }
    };

    const loop = () => {
      ox += (mx - ox) * 0.18;
      oy += (my - oy) * 0.18;
      if (outerRef.current) {
        outerRef.current.style.left = ox + "px";
        outerRef.current.style.top = oy + "px";
      }
      raf = requestAnimationFrame(loop);
    };

    const onDown = () => document.body.classList.add("cursor-click");
    const onUp = () => document.body.classList.remove("cursor-click");

    const addHover = (el: Element) => {
      el.addEventListener("mouseenter", () => document.body.classList.add("cursor-hover"));
      el.addEventListener("mouseleave", () => document.body.classList.remove("cursor-hover"));
    };

    document.addEventListener("mousemove", onMove);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("mouseup", onUp);
    raf = requestAnimationFrame(loop);

    // Initial hover binding
    const bindHovers = () => {
      document.querySelectorAll("a,button,[data-cur]").forEach(addHover);
    };
    bindHovers();
    const mo = new MutationObserver(bindHovers);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("mouseup", onUp);
      cancelAnimationFrame(raf);
      mo.disconnect();
    };
  }, []);

  return (
    <>
      <div id="c-outer" ref={outerRef} />
      <div id="c-inner" ref={innerRef} />
    </>
  );
}
