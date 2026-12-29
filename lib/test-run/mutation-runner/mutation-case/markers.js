export let Markers = {
  search: '<<<<<<< SEARCH',
  divider: '=======',
  replace: '>>>>>>> REPLACE',

  isMarker(line) {
    return [Markers.search, Markers.divider, Markers.replace].includes(line);
  },
};
