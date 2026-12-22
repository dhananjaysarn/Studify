import { motion, useInView, useReducedMotion } from "motion/react";
import { Fragment, useRef } from "react";

interface WordsPullUpProps {
  text: string;
  className?: string;
  style?: React.CSSProperties;
  delay?: number;
}

export function WordsPullUp({ text, className = "", style, delay = 0 }: WordsPullUpProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true });
  const reduceMotion = useReducedMotion(); // people who asked their device for less motion see the words immediately
  const words = text.split(" ");

  return (
    <div ref={ref} className={`inline-flex flex-wrap ${className}`} style={style}>
      {words.map((word, index) => (
        <Fragment key={`${word}-${index}`}>
        <motion.span
          initial={reduceMotion ? false : { y: 20, opacity: 0 }}
          animate={isInView || reduceMotion ? { y: 0, opacity: 1 } : {}}
          transition={{ duration: 0.6, delay: delay + index * 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="relative inline-block"
          style={{ marginRight: index === words.length - 1 ? 0 : "0.25em" }}
        >
          {word}
        </motion.span>
        {/* real space so textContent reads "Study smarter." */}
        {index < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </div>
  );
}
