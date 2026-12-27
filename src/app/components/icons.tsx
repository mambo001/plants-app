import type { PropsWithChildren } from "react";

function Icon(props: PropsWithChildren<{ size: number }>) {
  return (
    <svg
      aria-hidden="true"
      width={props.size}
      height={props.size}
      viewBox={`0 0 ${props.size} ${props.size}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flex: "none" }}
    >
      {props.children}
    </svg>
  );
}

export const SearchIcon = () => (
  <Icon size={20}>
    <circle cx={9} cy={9} r={6} />
    <path d="M13.5 13.5 18 18" />
  </Icon>
);

export const BackIcon = () => (
  <Icon size={20}>
    <path d="M12 4 6 10l6 6" />
  </Icon>
);

export const EditIcon = () => (
  <Icon size={20}>
    <path d="m4 16 1-4 8-8a1.4 1.4 0 0 1 2 0l1 1a1.4 1.4 0 0 1 0 2l-8 8-4 1Z" />
  </Icon>
);

export const CalendarIcon = () => (
  <Icon size={24}>
    <rect x={4} y={5} width={16} height={15} rx={3} />
    <path d="M4 10h16M9 3v4M15 3v4" />
  </Icon>
);

export const ListIcon = () => (
  <Icon size={24}>
    <path d="M5 6h14M5 12h14M5 18h9" />
  </Icon>
);

export const SproutIcon = () => (
  <Icon size={24}>
    <path d="M12 21v-9M12 12c0-4 3-6 7-6 0 4-3 6-7 6ZM12 15c0-3-2.500-5-6-5 0 3 2.500 5 6 5Z" />
  </Icon>
);
