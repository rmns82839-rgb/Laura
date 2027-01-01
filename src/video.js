export const embed = (id, auto) => `https://www.youtube.com/embed/${id}?rel=0&playsinline=1${auto ? '&autoplay=1' : ''}`
export const miniatura = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`
