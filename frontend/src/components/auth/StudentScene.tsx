/** Calm study-nook backdrop: soft sky, drifting clouds, bookshelf, lamp, plant, steaming tea. Pure SVG + CSS.
 *  Light mode is a gentle morning, dark mode a warm night. Motion is slow and switched off for reduced-motion users. */
export default function StudentScene() {
  return (
    <div aria-hidden="true" className="sf-scene pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <style>{`
        .sf-scene{--sky1:#dbe9ff;--sky2:#f3e8ff;--sky3:#ffe9dc;--hill1:#c9ddcf;--hill2:#b3cfbf;--wall:#f6f0e8;--desk:#c9a27a;--desk2:#b58d66;--glow:rgba(255,214,150,.55);--cloud:#ffffff;--star:0;--ink:#5b6b8c;background:linear-gradient(180deg,var(--sky1),var(--sky2) 55%,var(--sky3))}
        @media all{:root[data-theme="dark"] .sf-scene{--sky1:#141a3a;--sky2:#241f4a;--sky3:#3a2b4f;--hill1:#26305a;--hill2:#1d2547;--wall:#2a2640;--desk:#6b5340;--desk2:#55412f;--glow:rgba(255,190,110,.5);--cloud:#4a4f86;--star:1;--ink:#b7c0ee}}
        .sf-cloud{fill:var(--cloud);opacity:.85;animation:sf-drift 70s linear infinite}
        .sf-cloud.b{animation-duration:95s;animation-delay:-30s;opacity:.65}
        .sf-star{fill:#fff;opacity:calc(var(--star)*.9);animation:sf-twinkle 4s ease-in-out infinite}
        .sf-steam{fill:none;stroke:var(--ink);stroke-width:3;stroke-linecap:round;opacity:.45;animation:sf-steam 4s ease-in-out infinite}
        .sf-lamp{animation:sf-breathe 6s ease-in-out infinite}
        .sf-float{animation:sf-float 9s ease-in-out infinite}
        @keyframes sf-drift{from{transform:translateX(-260px)}to{transform:translateX(1500px)}}
        @keyframes sf-twinkle{50%{opacity:calc(var(--star)*.25)}}
        @keyframes sf-steam{0%,100%{transform:translateY(0);opacity:.15}50%{transform:translateY(-10px);opacity:.5}}
        @keyframes sf-breathe{50%{opacity:.75}}
        @keyframes sf-float{50%{transform:translateY(-12px)}}
        @media (prefers-reduced-motion: reduce){.sf-cloud,.sf-star,.sf-steam,.sf-lamp,.sf-float{animation:none}}
      `}</style>
      <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice" className="h-full w-full">
        {[[120, 90], [300, 150], [520, 70], [760, 130], [980, 80], [1100, 190]].map(([x, y], i) => <circle key={i} className="sf-star" style={{ animationDelay: `${i * 0.7}s` }} cx={x} cy={y} r="2.2" />)}
        <g className="sf-cloud"><ellipse cx="160" cy="130" rx="90" ry="26" /><ellipse cx="220" cy="115" rx="60" ry="24" /><ellipse cx="110" cy="118" rx="50" ry="20" /></g>
        <g className="sf-cloud b"><ellipse cx="300" cy="230" rx="110" ry="28" /><ellipse cx="370" cy="214" rx="64" ry="24" /></g>
        <path d="M0 560 Q200 470 420 540 T820 520 T1200 500 V800 H0Z" fill="var(--hill1)" />
        <path d="M0 620 Q260 540 520 610 T1200 590 V800 H0Z" fill="var(--hill2)" />
        {/* bookshelf */}
        <g transform="translate(70 360)"><rect width="230" height="300" rx="10" fill="var(--desk2)" opacity=".9" /><rect x="10" y="10" width="210" height="135" rx="6" fill="var(--wall)" opacity=".55" /><rect x="10" y="155" width="210" height="135" rx="6" fill="var(--wall)" opacity=".55" />
          {[["#8fb8de", 28], ["#f2b5a7", 22], ["#b9a6e8", 30], ["#a9d6b4", 24], ["#f7d58b", 26], ["#8fb8de", 20], ["#e7a0b8", 28]].map(([c, w], i, a) => <rect key={i} x={16 + a.slice(0, i).reduce((t, r) => t + (r[1] as number) + 4, 0)} y={145 - 100 - (i % 3) * 6} width={w as number} height={100 + (i % 3) * 6} rx="3" fill={c as string} />)}
          {[["#f7d58b", 34], ["#a9d6b4", 26], ["#8fb8de", 32], ["#f2b5a7", 28], ["#b9a6e8", 24]].map(([c, w], i, a) => <rect key={i} x={16 + a.slice(0, i).reduce((t, r) => t + (r[1] as number) + 4, 0)} y={290 - 96} width={w as number} height="96" rx="3" fill={c as string} />)}</g>
        {/* desk */}
        <rect x="0" y="690" width="1200" height="110" fill="var(--desk)" /><rect x="0" y="690" width="1200" height="10" fill="var(--desk2)" />
        {/* lamp + glow */}
        <g className="sf-lamp"><circle cx="930" cy="580" r="170" fill="var(--glow)" opacity=".32" /></g>
        <g transform="translate(900 520)"><path d="M30 170 V90 L70 40" stroke="var(--desk2)" strokeWidth="9" fill="none" strokeLinecap="round" /><path d="M40 28 L96 52 L84 78 Z" fill="#f5c26b" /><ellipse cx="30" cy="172" rx="34" ry="9" fill="var(--desk2)" /></g>
        {/* stack of books + notebook */}
        <g transform="translate(520 640)"><rect width="190" height="26" rx="4" fill="#8fb8de" /><rect x="10" y="-24" width="170" height="24" rx="4" fill="#f2b5a7" /><rect x="22" y="-46" width="150" height="22" rx="4" fill="#b9a6e8" /></g>
        <g transform="translate(300 668) rotate(-4)"><rect width="150" height="22" rx="3" fill="#fff" opacity=".9" /><rect x="8" y="5" width="134" height="3" fill="#cfd6e8" /><rect x="8" y="12" width="90" height="3" fill="#cfd6e8" /></g>
        {/* tea cup with steam */}
        <g transform="translate(462 650)"><rect width="44" height="38" rx="8" fill="#fff" opacity=".95" /><path d="M44 10 q18 2 0 20" stroke="#fff" strokeWidth="5" fill="none" /><path className="sf-steam" d="M12 -6 q-8 -12 0 -22" /><path className="sf-steam" style={{ animationDelay: "1.3s" }} d="M28 -4 q-8 -12 0 -22" /></g>
        {/* plant */}
        <g transform="translate(1060 610)"><path d="M40 80 Q30 30 8 6 M40 80 Q44 20 64 0 M40 80 Q60 40 84 34" stroke="#7fb58f" strokeWidth="8" fill="none" strokeLinecap="round" /><path d="M14 80h52l-8 36H22z" fill="#e3a58f" /></g>
        {/* floating paper cranes / stars of encouragement */}
        <g className="sf-float" transform="translate(640 300)"><path d="M0 20 L30 0 L60 20 L30 40Z" fill="#fff" opacity=".8" /></g>
        <g className="sf-float" style={{ animationDelay: "-4s" }} transform="translate(420 230)"><path d="M0 14 L22 0 L44 14 L22 28Z" fill="#fff" opacity=".65" /></g>
      </svg>
    </div>
  );
}
