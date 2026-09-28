// Aspecto que muestra cada tipo de señal en verde, ámbar y rojo
// (nombres de estado de la traffic_light_card)
export const SIGNAL_TYPES = {
  Full: { name: 'Círculo Completo', green: 'Green', yellow: 'Yellow', red: 'Red' },
  Straight: { name: 'Flecha Recto', green: 'StraightGreen', yellow: 'Yellow', red: 'Red' },
  Left: { name: 'Flecha Izquierda', green: 'GreenArrowLeft', yellow: 'Yellow', red: 'Red' },
  Right: { name: 'Flecha Derecha', green: 'GreenArrowRight', yellow: 'Yellow', red: 'Red' },
  UTurn: { name: 'Vuelta en U', green: 'GreenArrowUTurn', yellow: 'Yellow', red: 'Red' },
  Crosswalk: { name: 'Peatonal', green: 'Cross', yellow: 'DontCross', red: 'DontCross' },
  NoLeftTurn: { name: 'Prohibido Izquierda', green: 'NoLeftTurn', yellow: 'NoLeftTurn', red: 'NoLeftTurn' },
  NoRightTurn: { name: 'Prohibido Derecha', green: 'NoRightTurn', yellow: 'NoRightTurn', red: 'NoRightTurn' }
}
