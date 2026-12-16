// Each tuple is [ingredient, net amount per diner, rupees per diner, unit].
// A spice blend is packed together. Oil and salt are separate sachets.
const salt = ['Salt', 2, 1]
const oil = ['Sunflower oil', 10, 3, 'ml']
const paste = ['Ginger-garlic paste', 5, 3]
const herb = ['Fresh coriander', 3, 2]
const lemon = ['Lemon wedge', 1, 3, 'pc']
const chilli = ['Kashmiri chilli powder', 0.5, 1]
const onions = g => ['Onion', g, Math.ceil(g / 12)]
const tomatoes = g => ['Tomato', g, Math.ceil(g / 10)]
const potato = g => ['Potato', g, Math.ceil(g / 15)]
const rice = g => ['Basmati rice (dry)', g, Math.ceil(g / 5)]
const butter = g => ['Butter', g, Math.ceil(g * 0.8)]
const capsicum = g => ['Green capsicum', g, Math.ceil(g / 6)]

export const menu = [
  {
    id: 'paneer', name: 'Kadhai Paneer', category: 'Curries', time: 30, heat: 'Medium', skill: 'Easy',
    description: 'Tender paneer, crisp peppers and onion petals in a roasted coriander and tomato masala. Curry only.',
    allergens: 'Milk, cashews', tools: 'Kadhai or frying pan, blender',
    fresh: [['Paneer', 80, 46], tomatoes(100), onions(65), capsicum(40), ['Cashews', 5, 7], paste, herb, ['Ginger strips', 2, 2]],
    pantry: [['Kadhai masala', 4, 6], chilli, ['Kasuri methi', 0.3, 1], oil, salt],
    blend: 'Roasted coriander seed, dried chilli, fennel, cardamom, cinnamon, cloves and garam masala.',
    steps: [
      'Cube the paneer and capsicum. Cut half the onion into petals and chop the rest. Roughly chop the tomatoes.',
      'Heat half the oil. Soften the chopped onion, add tomatoes and cashews and cook until pulpy. Cool, then blend with {80} ml water.',
      'In the remaining oil, sear the capsicum and onion petals for 2 minutes. Lift them out. Briefly sauté the ginger-garlic paste in the pan.',
      'Stir in the purée, kadhai masala, chilli and salt to taste. Simmer for 6–8 minutes until glossy.',
      'Fold in the paneer and seared vegetables. Warm for 2 minutes. Finish with crushed kasuri methi, ginger strips and chopped coriander.'
    ],
    source: 'kadai-paneer-gravy-recipe', note: 'Four servings with 200–250 g paneer. Our larger main uses 80 g per diner, with extra capsicum.'
  },
  {
    id: 'kofta', name: 'Malai Kofta', category: 'Curries', time: 45, heat: 'Mild', skill: 'Intermediate',
    description: 'Three golden potato and paneer koftas per person in a silky cashew gravy. Curry only.',
    allergens: 'Milk, cashews', tools: 'Blender, saucepan, non-stick frying pan',
    fresh: [['Paneer', 60, 35], ['Boiled potato', 40, 5], tomatoes(95), onions(45), ['Cashews', 12, 16], ['Cream', 18, 12, 'ml'], butter(8), paste, herb],
    pantry: [['Cornflour', 7, 2], ['Kofta masala', 2.5, 5], ['Kasuri methi', 0.3, 1], chilli, ['Sunflower oil', 15, 4, 'ml'], salt],
    blend: 'Ground coriander, cumin, cardamom, cloves, cinnamon and garam masala.',
    steps: [
      'Grate paneer and boiled potato. Knead with cornflour, a pinch of salt, a little kofta masala and half the chopped coriander. Roll into {3} balls.',
      'Melt butter and soften chopped onions. Stir in ginger-garlic paste, chopped tomatoes, cashews and {80} ml water. Cover and simmer for 12 minutes.',
      'Cool and blend until smooth. Return to the pan with remaining masala, chilli and salt to taste. Simmer gently until creamy, adding a splash of water if thick.',
      'Heat the oil in a small non-stick pan. Pan-fry the koftas over medium heat, turning until golden all over and hot inside.',
      'Stir cream and crushed kasuri methi into the gravy off the heat. Pour over the koftas just before serving and garnish with coriander.'
    ],
    source: 'malai-kofta-recipe', note: '12–13 koftas for 4–6 people. We allow three per person and pan-fry them to limit the oil needed.'
  },
  {
    id: 'pav', name: 'Pav Bhaji', category: 'Street food', time: 35, heat: 'Medium', skill: 'Easy',
    description: 'Mumbai-style spiced vegetable mash with two buttery toasted pav per person.',
    allergens: 'Wheat, milk', tools: 'Saucepan, frying pan, potato masher',
    fresh: [['Pav rolls', 2, 18, 'pc'], potato(75), ['Cauliflower', 25, 4], ['Green peas', 20, 4], ['Carrot', 20, 2], onions(40), tomatoes(40), capsicum(20), butter(15), paste, herb, lemon],
    pantry: [['Pav bhaji masala', 3, 5], chilli, ['Sunflower oil', 4, 2, 'ml'], salt],
    blend: 'Coriander, cumin, dried chilli, pepper, fennel, cinnamon, cloves, turmeric and dried mango.',
    steps: [
      'Dice potato, carrot and cauliflower small. Boil with the peas until soft, about 15 minutes. Reserve the cooking water and mash the vegetables.',
      'Finely chop the onion, capsicum and tomato. Keep a spoonful of onion aside. Heat the oil and some butter and sauté the rest of the onion and capsicum.',
      'Add ginger-garlic paste, then tomato, chilli, salt and pav bhaji masala. Cook down to a thick paste.',
      'Mix in the mash and {75} ml cooking water. Mash again and simmer for 5 minutes. Add more water if needed.',
      'Split and toast the pav in the remaining butter. Serve with bhaji topped with onion, chopped coriander and a squeeze of lemon.'
    ],
    source: 'pav-bhaji-recipe-how-to-make-pav-bhaji-step-by-step-pictures', note: 'Eight pav and 300 g potato for four portions. We include two rolls and 75 g potato per diner.'
  },
  {
    id: 'biryani', name: 'Veg Biryani', category: 'Rice dishes', time: 50, heat: 'Medium', skill: 'Intermediate',
    description: 'Fragrant basmati layered with vegetables, caramelised onions, mint and spiced curd.',
    allergens: 'Milk', tools: 'Large saucepan, heavy pot with lid',
    fresh: [rice(90), ['Carrot', 30, 3], ['Cauliflower', 25, 4], ['Green peas', 25, 6], potato(25), ['French beans', 15, 3], onions(40), ['Plain curd', 55, 9], ['Mint leaves', 4, 3], paste, herb],
    pantry: [['Biryani masala', 3, 7], chilli, ['Ghee', 14, 14], salt],
    blend: 'Shahi jeera, cinnamon, cardamom, cloves, bay leaf, turmeric, nutmeg and mace.',
    steps: [
      'Rinse the rice and soak for 15 minutes. Cut vegetables into small even pieces. Thinly slice the onion.',
      'While the rice soaks, brown the onion in ghee. Reserve half for topping. Stir in ginger-garlic paste, vegetables, masala and chilli.',
      'Lower the heat. Add whisked curd, salt to taste and {20} ml water. Cover and simmer until the vegetables are nearly tender.',
      'Boil the drained rice in plenty of lightly salted water until the grains still have a firm centre, about 5 minutes. Drain.',
      'Layer the rice over the vegetables. Top with mint, coriander and reserved onion. Cover tightly, cook on low for 12–15 minutes, then rest for 5 minutes before fluffing.'
    ],
    source: 'veg-biryani', note: '400 g dry rice for four to five portions. We use the midpoint of 80–100 g per diner.'
  },
  {
    id: 'chana', name: 'Chana Masala', category: 'Curries', time: 25, heat: 'Spicy', skill: 'Easy',
    description: 'Chickpeas in a tangy tomato gravy with warming spices and a squeeze of lemon. Curry only.',
    allergens: '', tools: 'Frying pan with lid',
    fresh: [['Cooked chickpeas (drained)', 150, 28], tomatoes(90), onions(60), paste, ['Ginger strips', 2, 2], herb, lemon],
    pantry: [['Chana masala', 3.5, 6], ['Kashmiri chilli powder', 1, 2], oil, salt],
    blend: 'Coriander, cumin, garam masala, turmeric, bay leaf and dried mango.',
    steps: [
      'Finely chop the onion and tomato. Cook the onion in oil over medium heat until golden.',
      'Sauté the ginger-garlic paste for 30 seconds, then add tomato and salt to taste. Cook until soft.',
      'Mix in the chana masala and chilli. Stir for a minute, then add cooked chickpeas and {90} ml water.',
      'Simmer for 10–12 minutes. Mash a few chickpeas into the sauce to thicken. Finish with lemon, ginger strips and chopped coriander.'
    ],
    source: 'chana-masala', note: 'The recipe serves four from a cup of dry chickpeas or two cans. We use pre-cooked chickpeas, measured after draining.'
  },
  {
    id: 'dosa', name: 'Masala Dosa', category: 'Breakfast', time: 25, heat: 'Medium', skill: 'Intermediate',
    description: 'Two crisp dosas with mustard-tempered potato filling per person. Fermented batter included.',
    allergens: 'Mustard', tools: 'Flat tawa, frying pan, ladle',
    fresh: [['Fermented dosa batter', 160, 25], ['Boiled potato', 100, 10], onions(35), ['Green chilli', 2, 1], ['Curry leaves', 1, 1], ['Ginger', 2, 1], herb],
    pantry: [['Dosa tempering mix', 3, 4], ['Turmeric', 0.3, 1], oil, ['Salt', 1, 1]],
    blend: 'Black mustard seeds, cumin, chana dal and urad dal. Batter contains rice, urad dal, fenugreek, salt and water.',
    steps: [
      'Slice the onion, mince ginger and chilli, and lightly crush the boiled potato.',
      'Heat half the oil. Add the tempering mix and let the seeds crackle and dal turn golden. Add curry leaves, ginger, chilli and onion. Sauté until soft.',
      'Stir in turmeric, potato, salt to taste and {20} ml water. Cook for 4 minutes and add chopped coriander.',
      'Stir the batter, thinning with a little water if needed. On a warm tawa, spread one ladle into a thin circle from the centre outwards.',
      'Drizzle a little oil around the edge. Cook until golden and the top is set. Add filling, fold and repeat for {2} dosas in total.'
    ],
    source: 'masala-dosa-recipe', note: 'The source makes 20 dosas. We supply ready batter for two medium dosas per person with a more generous potato filling.'
  },
  {
    id: 'pulao', name: 'Tawa Pulao', category: 'Street food', tags: ['Rice dishes'], time: 30, heat: 'Spicy', skill: 'Easy',
    description: 'Basmati and colourful vegetables tossed on a hot tawa with butter and pav bhaji masala.',
    allergens: 'Milk', tools: 'Saucepan, wide frying pan',
    fresh: [rice(65), tomatoes(60), onions(35), potato(40), ['Green peas', 20, 4], ['Carrot', 20, 2], capsicum(20), butter(10), paste, herb, lemon],
    pantry: [['Pav bhaji masala', 3.5, 6], ['Cumin seeds', 0.5, 1], ['Kashmiri chilli powder', 1, 2], salt],
    blend: 'Coriander, cumin, dried chilli, pepper, fennel, cinnamon, cloves, turmeric and dried mango.',
    steps: [
      'Rinse rice and boil in plenty of water until just tender. Drain and spread on a plate to cool.',
      'Finely dice vegetables. Boil potato, carrot and peas until tender and drain.',
      'Heat butter and crackle cumin seeds. Sauté onion, then add ginger-garlic paste, tomato and salt to taste. Cook until jammy.',
      'Mix in the masala, chilli, capsicum and a splash of water. Stir-fry for 2 minutes. Add the cooked vegetables.',
      'Gently toss in the rice until piping hot. Squeeze over lemon and scatter with coriander.'
    ],
    source: 'tawa-pulao', note: 'Based on the half-cup raw rice version with mixed vegetables. Our main portion uses 65 g dry rice.'
  },
  {
    id: 'poha', name: 'Kanda Poha', category: 'Breakfast', time: 15, heat: 'Mild', skill: 'Easy',
    description: 'Light flattened rice with onion, roasted peanuts, curry leaves and lemon.',
    allergens: 'Peanuts, mustard', tools: 'Sieve, frying pan with lid',
    fresh: [['Thick poha', 60, 10], onions(45), ['Peanuts', 15, 5], ['Green chilli', 2, 1], ['Curry leaves', 1, 1], herb, lemon],
    pantry: [['Poha tempering mix', 1.5, 3], ['Turmeric', 0.4, 1], oil, ['Salt', 1, 1]],
    blend: 'Mustard seeds and cumin seeds.',
    steps: [
      'Rinse poha briefly in a sieve and drain. Let it soften while you finely chop the onion and chilli.',
      'Toast the peanuts in oil until crisp and remove. Add the tempering mix and let the seeds crackle.',
      'Add curry leaves, onion and chilli. Soften, then stir in turmeric. Add poha and salt to taste and mix gently.',
      'Sprinkle with a little water, cover and steam on low for 2–3 minutes. Finish with peanuts, lemon juice and chopped coriander.'
    ],
    source: 'poha-recipe-kanda-batata-poha', note: 'The recipe uses 1½ cups of flakes for two. We estimate 60 g per breakfast portion with peanuts and no optional potato.'
  }
]

export const byId = new Map(menu.map(dish => [dish.id, dish]))
export const areas = {
  Koramangala: '560034', Indiranagar: '560038', 'HSR Layout': '560102', Jayanagar: '560011', Whitefield: '560066'
}
export const stages = ['Order placed', 'Packing ingredients', 'Out for delivery', 'Delivered']
export const maxPeople = 8
export const kitFee = 15
export const maxKits = 20
export const quantities = (dish, people) =>
  [...dish.fresh, ...dish.pantry].map(([name, amount, price, unit = 'g']) => ({
    name, amount: Math.round(amount * people * 100) / 100, unit, price: price * people
  }))

export function previewKit({id, people, skip = [], stock = {}}) {
  const dish = byId.get(id)
  if (!dish || !Number.isInteger(people) || people < 1 || people > maxPeople || !Array.isArray(skip)) {
    throw new Error('Check your dish and serving size.')
  }
  const all = quantities(dish, people)
  if (!stock || Array.isArray(stock) || typeof stock !== 'object' ||
      new Set(skip).size !== skip.length || skip.some(name => !all.some(i => i.name === name))) {
    throw Error('Check your ingredient selection.')
  }
  for (const [name, value] of Object.entries(stock)) {
    const row = all.find(i => i.name === name)
    if (!row || skip.includes(name) || !Number.isFinite(value) || value <= 0 || value > 100000 ||
        Math.round(value * 100) / 100 !== value || (row.unit === 'pc' && !Number.isInteger(value))) {
      throw Error('Check your pantry amounts.')
    }
  }
  // Stock is a fixed amount reserved for this kit. A skipped row always means
  // the entire recipe amount, even after changing the number of servings.
  const home = [], ingredients = []
  for (const row of all) {
    const {name, unit, amount, price} = row
    const used = skip.includes(name) ? amount : Math.min(stock[name] || 0, amount)
    if (used) home.push({name, unit, amount:used})
    if (used < amount) {
      const left = Math.round((amount - used) * 100) / 100
      ingredients.push({...row, amount:left, price:Math.max(1, Math.round(price * left / amount))})
    }
  }
  const price = ingredients.reduce((total, item) => total + item.price, kitFee)
  return {id, name: dish.name, people, skip, stock, home, ingredients, price}
}

export function getKit(input) {
  const kit = previewKit(input)
  if (!kit.ingredients.length) throw Error('Your pantry already covers this kit.')
  return kit
}

export function quote(cart) {
  if (!Array.isArray(cart) || !cart.length || cart.length > maxKits) throw new Error('Choose 1–20 kits.')
  const kits = cart.map(getKit)
  const subtotal = kits.reduce((sum, kit) => sum + kit.price, 0)
  const delivery = subtotal >= 499 ? 0 : 29
  return {kits, subtotal, delivery, total: subtotal + delivery}
}
