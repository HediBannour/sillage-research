/**
 * Vrai pendant une composition (japonais, chinois, accent mort) : Entrée y choisit un caractère, elle ne valide rien.
 * Safari ne le signale que par le code 229.
 */
export const composing = (event: { nativeEvent: { isComposing: boolean; keyCode: number } }) => event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229;
