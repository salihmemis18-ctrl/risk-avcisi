// Uygulama ikonları: tek çizgi kalınlığı, 24'lük ızgara.

export type IconName =
  | "home" | "scan" | "check" | "pulse" | "doc" | "team" | "building" | "user" | "plus" | "camera"
  | "x" | "arrow" | "alert" | "trash" | "mail" | "logout" | "shield" | "clock" | "link" | "book" | "layers";

export default function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      {name === "home" && <><path {...p} d="M4 11 12 4l8 7" /><path {...p} d="M6 10v9h12v-9" /></>}
      {name === "scan" && <><path {...p} d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" /><path {...p} d="M7 12h10" /></>}
      {name === "check" && <><rect {...p} x="4" y="4" width="16" height="16" rx="3" /><path {...p} d="m8 12 3 3 5-6" /></>}
      {name === "pulse" && <path {...p} d="M3 12h4l2-5 4 10 2-5h6" />}
      {name === "doc" && <><path {...p} d="M7 3h7l4 4v14H7z" /><path {...p} d="M14 3v4h4M10 12h5M10 16h5" /></>}
      {name === "team" && <><circle {...p} cx="9" cy="9" r="3" /><circle {...p} cx="17" cy="10" r="2.3" /><path {...p} d="M3.5 19a5.5 5.5 0 0 1 11 0M14.5 19a4 4 0 0 1 6.5-3" /></>}
      {name === "building" && <><path {...p} d="M5 20V5h9v15M14 9h5v11" /><path {...p} d="M8 8h3M8 12h3M8 16h3M3 20h18" /></>}
      {name === "user" && <><circle {...p} cx="12" cy="8" r="3.5" /><path {...p} d="M5 20a7 7 0 0 1 14 0" /></>}
      {name === "plus" && <path {...p} d="M12 5v14M5 12h14" />}
      {name === "camera" && <><path {...p} d="M4 8h3l2-2.5h6L17 8h3v11H4z" /><circle {...p} cx="12" cy="13" r="3.5" /></>}
      {name === "x" && <path {...p} d="M6 6l12 12M18 6 6 18" />}
      {name === "arrow" && <path {...p} d="M5 12h14M13 6l6 6-6 6" />}
      {name === "alert" && <><path {...p} d="M12 4 2.5 20h19z" /><path {...p} d="M12 10v4M12 17v.5" /></>}
      {name === "trash" && <><path {...p} d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></>}
      {name === "mail" && <><rect {...p} x="3" y="5" width="18" height="14" rx="2" /><path {...p} d="m4 7 8 6 8-6" /></>}
      {name === "logout" && <><path {...p} d="M14 4h5v16h-5" /><path {...p} d="M10 8l-4 4 4 4M6 12h10" /></>}
      {name === "shield" && <path {...p} d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z" />}
      {name === "link" && <><path {...p} d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path {...p} d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>}
      {name === "book" && <><path {...p} d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z" /><path {...p} d="M4 20a2 2 0 0 0 2 1h13v-3M9 8h6" /></>}
      {name === "layers" && <><path {...p} d="M5 20V8l7-4 7 4v12" /><path {...p} d="M5 12h14M5 16h14M9 20v-3h6v3" /></>}
      {name === "clock" && <><circle {...p} cx="12" cy="12" r="8" /><path {...p} d="M12 8v4l3 2" /></>}
    </svg>
  );
}
