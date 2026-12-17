import type { ReactElement } from 'react'

export interface HelloProps {
  /** Name to greet. Defaults to "World". */
  name?: string
  /** Extra class names merged onto the root element, after the base class. */
  className?: string
}

export function Hello({
  name = 'World',
  className,
}: HelloProps = {}): ReactElement {
  const extras = className?.trim().split(/\s+/).filter(Boolean) ?? []
  const classes = ['tc-hello', ...extras].join(' ')
  return <div className={classes}>{`Hello, ${name}!`}</div>
}
