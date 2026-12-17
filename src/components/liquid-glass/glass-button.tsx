import {
  Children,
  cloneElement,
  type ButtonHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";

export type GlassButtonSize = "sm" | "md" | "lg" | "xl";
export type GlassButtonMaterial = "clear" | "tinted";
export type GlassButtonTempo = "default" | "quick";

type ChildProps = {
  className?: string;
  children?: ReactNode;
  [key: string]: unknown;
};

export type GlassButtonProps = {
  children?: ReactNode;
  material?: GlassButtonMaterial;
  size?: GlassButtonSize;
  icon?: ReactNode;
  iconPosition?: "start" | "end";
  tint?: number;
  pull?: boolean;
  asChild?: boolean;
  tempo?: GlassButtonTempo;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className" | "ref">;

const sizes: Record<GlassButtonSize, string> = {
  sm: "h-8 gap-1.5 px-4 text-[13px] [&_svg]:size-3.5",
  md: "h-10 gap-2 px-5 text-sm [&_svg]:size-4",
  lg: "h-12 gap-2 px-6 text-[15px] [&_svg]:size-[18px]",
  xl: "h-16 gap-2.5 px-8 text-lg [&_svg]:size-5",
};

const appearances: Record<GlassButtonMaterial, string> = {
  clear:
    "border border-black/10 bg-white/70 text-neutral-900 shadow-sm dark:border-white/15 dark:bg-[#182238]/95 dark:text-white",
  tinted:
    "border border-cyan-300/25 bg-cyan-950/75 text-cyan-50 shadow-sm",
};

export function GlassButton({
  children,
  material = "clear",
  size = "md",
  icon,
  iconPosition = "end",
  tint: _tint,
  pull: _pull = true,
  asChild = false,
  tempo,
  className = "",
  type = "button",
  ref,
  ...rest
}: GlassButtonProps) {
  void _tint;
  void _pull;

  const child = asChild ? (Children.only(children) as ReactElement<ChildProps>) : null;
  const childClassName = child?.props.className ?? "";
  const ownClasses = `${childClassName} ${className}`;
  const corners = /(^|\s)!?rounded-/.test(ownClasses) ? "" : "rounded-full";
  const classes = [
    "inline-flex shrink-0 cursor-pointer items-center justify-center font-semibold whitespace-nowrap select-none outline-none",
    "focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2",
    "disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:opacity-40 [&_svg]:shrink-0",
    corners,
    sizes[size],
    appearances[material],
  ].filter(Boolean).join(" ");

  const content = (label: ReactNode) => (
    <>
      {icon && iconPosition === "start" && <span aria-hidden="true">{icon}</span>}
      <span>{label}</span>
      {icon && iconPosition === "end" && <span aria-hidden="true">{icon}</span>}
    </>
  );

  if (child) {
    const childProps: ChildProps = {
      ...(rest as ChildProps),
      "data-glass-tempo": tempo,
      "data-glass-host": "",
      className: `${classes} ${childClassName} ${className}`.trim(),
    };
    return cloneElement(child, childProps, content(child.props.children));
  }

  return (
    <button ref={ref} data-glass-tempo={tempo} data-glass-host="" type={type} className={`${classes} ${className}`.trim()} {...rest}>
      {content(children)}
    </button>
  );
}

export default GlassButton;
