import clsx from "clsx";
import Container from "./Container";

const spacings = {
  sm: "py-10",
  md: "py-16",
  lg: "py-24",
  xl: "py-32",
};

export default function Section({
  children,
  className = "",
  spacing = "lg",
  container = "lg",
}) {
  return (
    <section
      className={clsx(
        spacings[spacing] || spacings.lg,
        className
      )}
    >
      <Container size={container}>
        {children}
      </Container>
    </section>
  );
}