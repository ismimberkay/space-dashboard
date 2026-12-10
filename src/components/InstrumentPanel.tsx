import type { ComponentPropsWithoutRef, ReactNode } from "react";

type PanelElement = "section" | "article" | "div";

type Props<T extends PanelElement = "section"> = {
  as?: T;
  children: ReactNode;
  className?: string;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "children" | "className">;

export function InstrumentPanel<T extends PanelElement = "section">({
  as,
  children,
  className = "",
  ...rest
}: Props<T>) {
  const Component = (as ?? "section") as PanelElement;
  const classes = `instrument-panel rounded-2xl p-4 sm:p-5 ${className}`.trim();

  if (Component === "article") {
    return (
      <article className={classes} {...(rest as ComponentPropsWithoutRef<"article">)}>
        {children}
      </article>
    );
  }

  if (Component === "div") {
    return (
      <div className={classes} {...(rest as ComponentPropsWithoutRef<"div">)}>
        {children}
      </div>
    );
  }

  return (
    <section className={classes} {...(rest as ComponentPropsWithoutRef<"section">)}>
      {children}
    </section>
  );
}
