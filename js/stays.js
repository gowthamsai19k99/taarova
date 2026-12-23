// The guest house we can book in Tosh, used on the stay page and on trips that sleep there. Each photo is shown once per page.
const p = (file, name) => ({ image_url: `img/tosh-stay-${file}.jpg`, name });
export const TOSH = {
  name: 'Our mountain stay in Tosh', url: 'stay.html',
  top: [p('view', 'The snow peaks you see from the stay'), p('cafe', 'Window seats in the wooden café'), p('bright', 'Room with wide windows and a balcony door'), p('building', 'The guest house on the hillside'), p('lake', 'The valley in winter')],
  rooms: [p('double', 'Double room'), p('family', 'Room with three beds, for a family or friends'), p('bath', 'Bathroom with a glass shower screen')],
  cafe: [p('winter', 'The dining hall'), p('food1', 'Eggs in tomato sauce with hummus, salad and pita')]
};
