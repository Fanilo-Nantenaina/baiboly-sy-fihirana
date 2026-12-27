/** Signe de l’app : la Baiboly ouverte sous la croix. */
export function Emblem() {
  return (
    <svg className="emblem" viewBox="0 0 1024 1024" aria-hidden>
      <rect width="1024" height="1024" rx="224" fill="#7a1f2b" />
      <path d="M232 300c90-40 190-40 280 10v470c-90-50-190-50-280-10z" fill="#fbf8f3" />
      <path d="M792 300c-90-40-190-40-280 10v470c90-50 190-50 280-10z" fill="#efe6d8" />
      <path d="M492 180h40v90h70v40h-70v150h-40V310h-70v-40h70z" fill="#e0a46b" />
    </svg>
  );
}
