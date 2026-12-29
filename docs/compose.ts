import type { View } from "../src"

// Guide-only classic JSX factory. Templates still create the DOM.
export function compose<P>(part: (props: P) => View, props: P, child?: View) {
  return part(child === undefined ? props : { ...props, children: child })
}

export declare namespace compose {
  namespace JSX {
    type Element = View
    interface ElementChildrenAttribute { children: unknown }
    interface IntrinsicElements {}
  }
}
