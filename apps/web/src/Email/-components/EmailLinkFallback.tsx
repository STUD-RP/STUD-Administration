import { Link, Text } from "react-email"

interface EmailLinkFallbackProps extends React.PropsWithChildren {
  href: string
}
export const EmailLinkFallback: React.FC<EmailLinkFallbackProps> = (props) => {
  const { href, children } = props

  return (
    <>
      <Text className="m-0 text-[14px] text-[#374151]">{children}</Text>
      <Link href={href} className="text-[12px] break-all text-[#c1002a] underline">
        {href}
      </Link>
    </>
  )
}
