type BrandMarkProps = {
  className?: string;
};

/** FeatherFold with both F letters in accent color */
export function BrandMark({ className }: BrandMarkProps) {
  return (
    <span className={className}>
      <span className="brand-f">F</span>eather
      <span className="brand-f">F</span>old
    </span>
  );
}
