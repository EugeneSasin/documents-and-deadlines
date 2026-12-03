import styles from '../app/App.module.css';

export function DrawnDie({ value, rolling = false }: { value?: number; rolling?: boolean }) {
  const label = rolling ? 'Кубик d20 катится' : value === undefined ? 'Кубик d20' : `На кубике ${value}`;
  return <div className={`${styles.drawnDie} ${rolling ? styles.dieRolling : ''}`} role="img" aria-label={label}>
    <svg viewBox="0 0 160 174" fill="none" aria-hidden="true">
      <ellipse className={styles.dieShadow} cx="80" cy="163" rx="48" ry="6" fill="#352347" opacity=".13"/>
      <g className={styles.dieBody} stroke="#68452f" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M80 11 141 46 140 118 80 151 20 118 19 46Z" fill="#efb852"/>
        <path d="M80 11 80 43 19 46Z" fill="#fff0bb"/>
        <path d="M80 11 141 46 80 43Z" fill="#ffd77b"/>
        <path d="M19 46 80 43 47 105Z" fill="#ffe4a0"/>
        <path d="M19 46 47 105 20 118Z" fill="#dda350"/>
        <path d="M80 43 141 46 113 105Z" fill="#f3bb5c"/>
        <path d="M141 46 140 118 113 105Z" fill="#ce8b45"/>
        <path d="M47 105 113 105 80 151Z" fill="#f7cb78"/>
        <path d="M20 118 47 105 80 151Z" fill="#be894c"/>
        <path d="M113 105 140 118 80 151Z" fill="#e6a453"/>
        <path d="M80 43 113 105 47 105Z" fill="#fff1c4"/>
        <path d="M80 11C99 21 122 34 141 46L140 118C121 128 99 141 80 151L20 118 19 46C38 34 61 21 80 11Z" strokeWidth="3.8"/>
        <path d="M31 45 70 23M132 55 131 78" stroke="#fff9dd" strokeWidth="3.2"/>
        <text x="80" y="91" textAnchor="middle" stroke="#fff1c4" strokeWidth="1" paintOrder="stroke" fill="#553c31" fontSize="30" fontWeight="800" fontFamily="system-ui, sans-serif">{rolling ? '?' : value ?? '?'}</text>
      </g>
    </svg>
  </div>;
}
