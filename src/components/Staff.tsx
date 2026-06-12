"use client";

import { useEffect, useRef } from "react";
import { noteToVex } from "@/lib/music";
import type { Clef, Note } from "@/lib/types";

interface StaffProps {
  /** Each group is a chord drawn as one note head stack. A single bass note is [["C4"]]. */
  groups: Note[][];
  clef?: Clef;
  /** Optional labels rendered under each group (e.g. chord slot numbers). */
  height?: number;
}

/**
 * Minimal VexFlow renderer. We only show note heads (typically the bass note)
 * as a visual anchor — the actual exercise is in the audio. Colors inherit the
 * daisyUI theme via `currentColor` (see globals.css).
 */
export default function Staff({ groups, clef = "treble", height = 120 }: StaffProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    const host = hostRef.current;
    if (!host) return;

    (async () => {
      const VF = await import("vexflow");
      if (cancelled || !hostRef.current) return;
      const { Renderer, Stave, StaveNote, Accidental, Formatter } = VF;

      host.innerHTML = "";
      const width = Math.max(220, host.clientWidth || 280);

      const renderer = new Renderer(host, Renderer.Backends.SVG);
      renderer.resize(width, height);
      const context = renderer.getContext();

      const stave = new Stave(8, 10, width - 16);
      stave.addClef(clef);
      stave.setContext(context).draw();

      const safeGroups = groups.length ? groups : [["C4"]];
      const notes = safeGroups.map((group) => {
        const keys = group.map((n) => noteToVex(n).key);
        const staveNote = new StaveNote({ clef, keys, duration: "q" });
        group.forEach((n, i) => {
          const acc = noteToVex(n).accidental;
          if (acc) staveNote.addModifier(new Accidental(acc), i);
        });
        return staveNote;
      });

      Formatter.FormatAndDraw(context, stave, notes);
    })();

    return () => {
      cancelled = true;
    };
  }, [groups, clef, height]);

  return <div ref={hostRef} className="vf-staff w-full overflow-x-auto text-base-content" />;
}
