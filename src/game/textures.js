// Miniaturas de los coches renderizadas desde Blender (public/cars).
export function carImage(car) {
  return `${import.meta.env.BASE_URL}cars/${car.id}.png`
}
