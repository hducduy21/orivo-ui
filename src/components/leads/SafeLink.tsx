/** Stored URLs are user input: a link only for http(s), otherwise plain text. */
export function SafeLink({ value }: { value: string | null | undefined }) {
  if (!value || !/^https?:\/\//i.test(value)) return <>{value}</>
  return (
    <a
      href={value}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="break-all text-(--blue-600)"
    >
      {value}
    </a>
  )
}
