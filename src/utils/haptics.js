/**
 * Un golpecito al pasar de una hora a otra, donde el móvil lo permite (Android;
 * en iPhone Safari no da acceso a la vibración). Más marcado al cambiar de
 * tramo: se nota al entrar en las horas caras sin mirar.
 *
 * El navegador solo deja vibrar si ya se ha tocado algo en la página, y quien
 * pide menos movimiento tampoco quiere esto.
 */
export const hapticTick = (strong = false) => {
  if (!navigator.vibrate || navigator.userActivation?.hasBeenActive === false) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  navigator.vibrate(strong ? 18 : 6);
};

export default hapticTick;
