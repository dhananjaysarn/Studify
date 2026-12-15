import { motion, useInView } from "motion/react";
import { useRef } from "react";

interface WordsPullUpProps {
  text: string;
  className?: string;
  style?: React.CSSProperties;
  delay?: number;
}

export function WordsPullUp({ text, className = "", style, delay = 0 }: WordsPullUpProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true });

  return (
    <div ref={ref} className={`inline-flex flex-wrap ${className}`} style={style}>
      {text.split(" ").map((word, index) => (
        <motion.span
          key={`${word}-${index}`}
          initial={{ y: 20, opacity: 0 }}
          animate={isInView ? { y: 0, opacity: 1 } : {}}
          transition={{ duration: 0.6, delay: delay + index * 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="relative inline-block"
          style={{ marginRight: index === text.split(" ").length - 1 ? 0 : "0.25em" }}
        >
          {word}
        </motion.span>
      ))}
    </div>
  );
}
