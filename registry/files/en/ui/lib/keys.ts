/**
 * True during a composition (Japanese, Chinese, dead accent): Enter chooses a character there, it submits nothing.
 * Safari only reports it with code 229.
 */
export const composing = (event: { nativeEvent: { isComposing: boolean; keyCode: number } }) => event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229;
