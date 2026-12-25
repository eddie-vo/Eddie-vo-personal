import Markdown from "react-markdown"

export function ArticleMarkdown({ children }: { children: string }) {
  return (
    <Markdown
      components={{
        h2: (props) => <h2 className="pt-6 text-3xl leading-snug text-[#0d0d0f]">{props.children}</h2>,
        h3: (props) => <h3 className="pt-3 text-2xl leading-snug text-[#0d0d0f]">{props.children}</h3>,
        ul: (props) => <ul className="list-disc space-y-3 pl-6">{props.children}</ul>,
        ol: (props) => <ol className="list-decimal space-y-3 pl-6">{props.children}</ol>,
        a: (props) => (
          <a href={props.href} className="underline decoration-[#8b693c]/50 underline-offset-4 hover:text-[#8b693c]">
            {props.children}
          </a>
        ),
        img: (props) => (
          <img src={props.src} alt={props.alt ?? ""} width={1280} height={720} loading="lazy" className="h-auto w-full rounded-[2px]" />
        ),
      }}
    >
      {children}
    </Markdown>
  )
}
