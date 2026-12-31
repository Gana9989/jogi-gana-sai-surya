// The intro and the CRT share the same eleven-by-nine phosphor pattern.
export const heart = [
  '01110001110',
  '11111011111',
  '11111111111',
  '11111111111',
  '01111111110',
  '00111111100',
  '00011111000',
  '00001110000',
  '00000100000',
].flatMap((row, y) => [...row].flatMap((bit, x) => (bit === '1' ? [[x, y]] : [])))
