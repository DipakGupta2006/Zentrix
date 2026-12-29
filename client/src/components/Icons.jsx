const iconProps = (size = 18, className = "") => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  className: className || undefined,
});

export const LogoMarkIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M4.5 6.5h15L6 17.5h13.5"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="19" cy="6.5" r="1.5" fill="#D4AF6A" />
  </svg>
);

export const MenuIcon = ({ size = 18 }) => (
  <svg {...iconProps(size)}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);

export const HomeIcon = ({ size = 18 }) => (
  <svg {...iconProps(size)}>
    <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1z" />
  </svg>
);

export const WalletIcon = ({ size = 18 }) => (
  <svg {...iconProps(size)}>
    <rect x="2.5" y="5.5" width="19" height="13" rx="2.5" />
    <path d="M2.5 10h19M7 14.5h3" />
  </svg>
);

export const PlusCircleIcon = ({ size = 18 }) => (
  <svg {...iconProps(size)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v8M8 12h8" />
  </svg>
);

export const ArrowLeftRightIcon = ({ size = 18 }) => (
  <svg {...iconProps(size)}>
    <path d="M4 8h15m0 0-3.5-3.5M19 8l-3.5 3.5M20 16H5m0 0 3.5-3.5M5 16l3.5 3.5" />
  </svg>
);

export const ArrowUpRightIcon = ({ size = 18 }) => (
  <svg {...iconProps(size)}>
    <path d="M7 17 17 7M9 7h8v8" />
  </svg>
);

export const ArrowDownLeftIcon = ({ size = 18 }) => (
  <svg {...iconProps(size)}>
    <path d="M17 7 7 17M15 17H7V9" />
  </svg>
);

export const HistoryIcon = ({ size = 18 }) => (
  <svg {...iconProps(size)}>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3.5V8h4.5M12 7.5v4.8l3.2 1.8" />
  </svg>
);

export const ShieldCheckIcon = ({ size = 18 }) => (
  <svg {...iconProps(size)}>
    <path d="M12 3 4.5 6.2V12c0 4.8 3.2 7.9 7.5 9.2 4.3-1.3 7.5-4.4 7.5-9.2V6.2L12 3z" />
    <path d="m8.8 12.2 2.2 2.2 4.4-4.4" />
  </svg>
);

export const LayersIcon = ({ size = 18 }) => (
  <svg {...iconProps(size)}>
    <path d="m12 3 9 5-9 5-9-5 9-5z" />
    <path d="m3 12.5 9 5 9-5M3 16.5l9 5 9-5" />
  </svg>
);

export const LockIcon = ({ size = 18 }) => (
  <svg {...iconProps(size)}>
    <rect x="4.5" y="10.5" width="15" height="10" rx="2" />
    <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
  </svg>
);

export const MailIcon = ({ size = 18 }) => (
  <svg {...iconProps(size)}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3.5 6.5 8.5 6.2 8.5-6.2" />
  </svg>
);

export const KeyIcon = ({ size = 18 }) => (
  <svg {...iconProps(size)}>
    <circle cx="8" cy="14" r="4" />
    <path d="m11 11 8-8M16 6l2.5 2.5M14 8l2 2" />
  </svg>
);

export const CheckCircleIcon = ({ size = 18 }) => (
  <svg {...iconProps(size)}>
    <circle cx="12" cy="12" r="9" />
    <path d="m8.5 12.3 2.4 2.4 4.8-5" />
  </svg>
);

export const ClockIcon = ({ size = 18 }) => (
  <svg {...iconProps(size)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

export const XCircleIcon = ({ size = 18 }) => (
  <svg {...iconProps(size)}>
    <circle cx="12" cy="12" r="9" />
    <path d="m9 9 6 6M15 9l-6 6" />
  </svg>
);

export const CopyIcon = ({ size = 16 }) => (
  <svg {...iconProps(size)}>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 3h9a1.5 1.5 0 0 1 1.5 1.5V5" />
  </svg>
);

export const CheckIcon = ({ size = 16 }) => (
  <svg {...iconProps(size)}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

export const RefreshIcon = ({ size = 16 }) => (
  <svg {...iconProps(size)}>
    <path d="M20 12a8 8 0 1 1-2.3-5.6L20 8.5" />
    <path d="M20 3.5v5h-5" />
  </svg>
);

export const LogOutIcon = ({ size = 16 }) => (
  <svg {...iconProps(size)}>
    <path d="M9 20H5.5A1.5 1.5 0 0 1 4 18.5v-13A1.5 1.5 0 0 1 5.5 4H9" />
    <path d="M16 16.5 20.5 12 16 7.5M20 12H9.5" />
  </svg>
);

export const EyeIcon = ({ open, size = 18 }) => (
  <svg {...iconProps(size)}>
    {open ? (
      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19M1 1l22 22" />
    ) : (
      <>
        <path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" />
        <circle cx="12" cy="12" r="3" />
      </>
    )}
  </svg>
);

export const AlertCircleIcon = ({ size = 18 }) => (
  <svg {...iconProps(size)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v4.5M12 16h.01" />
  </svg>
);

export const InboxIcon = ({ size = 18 }) => (
  <svg {...iconProps(size)}>
    <path d="M3 13V6.5A2 2 0 0 1 5 4.5h14a2 2 0 0 1 2 2V13" />
    <path d="M3 13h5l1.5 2.5h5L16 13h5v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5z" />
  </svg>
);

export const BuildingBankIcon = ({ size = 18 }) => (
  <svg {...iconProps(size)}>
    <path d="M3 9.5 12 4l9 5.5H3z" />
    <path d="M5.5 9.5v8M10 9.5v8M14 9.5v8M18.5 9.5v8M3 19.5h18" />
  </svg>
);

export const EmvChipIcon = () => (
  <svg width="38" height="28" viewBox="0 0 38 28" fill="none" aria-hidden="true">
    <rect x="0.75" y="0.75" width="36.5" height="26.5" rx="5" fill="#D9BE84" fillOpacity="0.92" stroke="#8C6D32" strokeWidth="1.2" />
    <path d="M1 10h11M1 18h11M26 10h11M26 18h11M12.5 1v26M25.5 1v26M12.5 14h13" stroke="#785B24" strokeOpacity="0.65" strokeWidth="1" />
    <rect x="14.5" y="8" width="9" height="12" rx="2" stroke="#785B24" strokeOpacity="0.55" strokeWidth="1" />
  </svg>
);

export const ContactlessIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d="M8.5 8.5a5 5 0 0 1 0 7" />
    <path d="M12 6a8.5 8.5 0 0 1 0 12" />
    <path d="M15.5 3.5a12 12 0 0 1 0 17" />
  </svg>
);

export const ArrowRightIcon = ({ size = 16 }) => (
  <svg {...iconProps(size)}>
    <path d="M5 12h14m0 0-5-5m5 5-5 5" />
  </svg>
);
