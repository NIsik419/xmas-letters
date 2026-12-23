import { textLength } from "@/lib/codec";

export default function CharCount({ value, max, id }: { value: string; max: number; id?: string }) {
  const n = textLength(value);
  return (
    <span id={id} className={`text-xs tabular-nums ${n > max ? "text-berry" : "text-cream/50"}`}>
      {n}/{max}
    </span>
  );
}
