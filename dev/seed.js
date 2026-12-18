// Test data for screenshots only.
window.SEED = async function () {
  const t = FP.d.today(), a = (n) => FP.d.addDays(t, n), mon = t.slice(0, 7);
  const L = [
    ['event', { title: 'Mama birthday dinner', date: a(1), time: '19:30', person: 'All' }], ['event', { title: 'Office', date: t, time: '09:00', person: 'Papa', hours: 9 }],
    ['event', { title: 'School', date: t, time: '07:30', person: 'Lado', hours: 6 }], ['event', { title: 'School', date: t, time: '07:30', person: 'Babu', hours: 6 }],
    ['event', { title: 'Tuition', date: t, time: '16:00', person: 'Babu', hours: 1.5 }], ['event', { title: 'Dance class', date: t, time: '17:00', person: 'Lado', hours: 1.5 }],
    ['event', { title: 'Cricket practice', date: a(1), time: '06:00', person: 'Babu' }], ['event', { title: 'Bank visit', date: a(1), time: '09:30', person: 'Papa' }],
    ['doctor', { title: 'Dr. Sen', person: 'Maa', date: t, time: '10:30' }], ['task', { title: 'Pay CESC bill', date: t, person: 'Papa' }],
    ['task', { title: 'Book gas cylinder', person: 'Maa' }], ['task', { title: 'Carry reports to doctor', person: 'Maa' }],
    ['shopping', { title: 'Milk', qty: '2 L' }], ['shopping', { title: 'Eggs', qty: '12' }], ['shopping', { title: 'Gobindobhog rice' }],
    ['school', { title: 'Parent-teacher meeting', kind: 'Meeting', date: a(4), time: '16:00', person: 'Lado' }], ['school', { title: 'Christmas programme', kind: 'Programme', date: a(6), person: 'Babu' }],
    ['school', { title: 'Unit test', kind: 'Exam', date: a(18), person: 'Lado' }], ['leave', { title: 'On leave', person: 'Papa', date: a(7), end_date: a(9) }],
    ['annual', { title: 'Saraswati Puja, school reopens', month: 'Jan' }], ['annual', { title: 'Annual exams, car insurance', month: 'Mar' }], ['annual', { title: 'Durga Puja trip', month: 'Oct' }],
    ['job', { title: 'Car service', person: 'Papa', date: a(10) }], ['job', { title: 'LIC premium', person: 'Papa', date: a(12) }], ['job', { title: 'Winter clothes out', person: 'Maa', done: true }], ['job', { title: 'Science project', person: 'Lado' }],
    ['bill', { title: 'Wi-Fi', date: a(6), amount: 799, repeat: 'monthly', person: 'Papa' }], ['bill', { title: 'Electricity (CESC)', date: t, amount: 2340, repeat: 'monthly', person: 'Papa' }], ['bill', { title: 'Mobile recharge', date: a(2), amount: 599, repeat: 'monthly' }],
    ['renewal', { group: 'Vehicles', title: 'Bike insurance', person: 'Papa', date: a(20) }], ['renewal', { group: 'Vehicles', title: 'Car PUC', person: 'Papa', date: a(8) }], ['renewal', { group: 'Licences and IDs', title: 'Driving licence', person: 'Papa', date: a(400) }],
    ['renewal', { group: 'My certificates', title: 'First aid refresher', person: 'Papa', date: a(75) }], ['renewal', { group: 'Courses', title: 'Safety course', person: 'Papa', date: a(140) }],
    ['memory', { title: 'Winter picnic at Diamond Harbour', date: '2024-' + t.slice(5), person: 'Maa', story: 'Sunny day by the river, Babu flew a kite', photos: ['f/1.jpg'] }],
    ['chore', { title: 'Fold clothes', person: 'Lado', repeat: 'daily', stars: 1 }], ['chore', { title: 'Set the table', person: 'Lado', repeat: 'daily', stars: 1, done: true }], ['chore', { title: 'Homework', person: 'Babu', repeat: 'daily', stars: 1 }], ['chore', { title: 'Feed fish', person: 'Babu', repeat: 'daily', done: true }], ['chore', { title: 'Water plants', person: 'Maa', repeat: 'weekly' }], ['chore', { title: 'Car wash', person: 'Papa', repeat: 'weekly' }],
    ['routine', { title: 'Brush teeth', person: 'Lado', done: true }], ['routine', { title: 'Water bottle', person: 'Lado' }], ['routine', { title: 'Pack school bag', person: 'Babu' }], ['routine', { title: 'Homework diary', person: 'Babu' }],
    ['meal', { date: t, title: 'Khichuri and begun bhaja' }], ['meal', { date: a(1), title: 'Egg curry and rice' }], ['note', { title: 'PTM moved to Tuesday', person: 'Maa' }], ['note', { title: 'Gas cylinder comes Saturday', person: 'Papa' }],
    ['grocery', { title: 'Atta', level: 'low' }], ['grocery', { title: 'Mustard oil', level: 'out' }], ['grocery', { title: 'Rice', level: 'full' }],
    ['hisab', { kind: 'Newspaper', title: 'Newspaper', date: t, qty: 18, amount: 270 }], ['hisab', { kind: 'Water cans', title: 'Water cans', date: t, qty: 9, amount: 360 }],
    ['maid', { date: t, present: 'yes', title: 'Didi' }], ['maid', { date: a(-1), present: 'yes', title: 'Didi' }], ['maid', { date: a(-2), present: 'no', title: 'Didi' }],
    ['service', { title: 'Water purifier filter', date: a(10) }], ['service', { title: 'AC service', date: a(80) }], ['meter', { kind: 'Electricity', title: 'Electricity', date: t, reading: 4812 }], ['meter', { kind: 'Electricity', title: 'Electricity', date: a(-30), reading: 4626 }],
    ['ticket', { title: 'Howrah to Puri', date: a(9), time: '22:35', person: 'All', status: 'Confirmed', pnr: '1234567890' }], ['guest', { title: 'Mama and Mami', date: a(8), end_date: a(10) }],
    ['marks', { person: 'Lado', title: 'Half yearly', scores: 'Maths 92, Science 88' }], ['birthday', { title: "Lado's birthday", date: '2015-' + a(12).slice(5), repeat: 'yearly' }], ['puja', { title: 'Ekadashi fast', date: a(4), person: 'Maa' }],
    ['healthtest', { person: 'Papa', title: 'Blood sugar (fasting)', date: a(10), repeat: 'every 3 months' }], ['healthtest', { person: 'Maa', title: 'Thyroid', date: a(18) }], ['vaccine', { person: 'Babu', title: 'Flu shot', date: a(-40), done: true }],
    ['exercise', { person: 'Papa', title: 'Morning walk', time: '06:30', target: 5 }], ['exercise', { person: 'Maa', title: 'Yoga', time: '07:00', target: 6 }],
    ['body', { person: 'Papa', date: a(-90), weight: 82, height: 172 }], ['body', { person: 'Papa', date: a(-60), weight: 81 }], ['body', { person: 'Papa', date: a(-30), weight: 80.2 }], ['body', { person: 'Papa', date: t, weight: 79.5 }],
    ['body', { person: 'Lado', date: a(-60), weight: 31, height: 140 }], ['body', { person: 'Lado', date: t, weight: 32.4, height: 142 }],
    ['med', { title: 'Paracetamol tablets', use: 'Fever, body ache', who: 'Adults', date: a(190), stock: 'full', dose: 'As on label' }], ['med', { title: 'ORS sachets', use: 'Dehydration', who: 'All', date: a(270), stock: 'low' }], ['med', { title: 'Antacid', use: 'Acidity', who: 'Adults', date: a(-8), stock: 'full' }],
    ['dose', { person: 'Babu', title: 'Paracetamol syrup', date: t, time: '14:10' }], ['card', { person: 'Papa', blood: 'B+', allergy: 'None known', regular: 'BP tablet' }], ['card', { person: 'Lado', blood: '', allergy: 'Dust' }],
    ['trip', { kind: 'Weekly outing', title: 'Eco Park, boating', date: a(2), status: 'Booked' }], ['trip', { kind: 'Every 6 months', title: 'Darjeeling and Gangtok', date: a(150), status: 'Saving', budget: 75000, saved: 31000 }], ['trip', { kind: 'Monthly outing', title: 'Nicco Park', date: a(-20), status: 'Done' }],
    ['idea', { kind: 'Weekly outing', title: 'Victoria Memorial', likes: ['Papa', 'Maa', 'Lado'] }], ['idea', { kind: 'Weekly outing', title: 'Science City', likes: ['Babu'] }], ['idea', { kind: 'Every 3 months', title: 'Mandarmani beach', likes: ['Lado', 'Babu'] }],
    ['star', { person: 'Lado', stars: 14, title: 'Start', date: t }], ['star', { person: 'Babu', stars: 11, title: 'Start', date: t }], ['reward', { title: 'Movie pick on Sunday', cost: 10 }], ['reward', { title: 'Ice cream outing', cost: 15 }],
    ['study', { person: 'Lado', title: 'Maths chapter 7', date: a(1) }], ['study', { person: 'Babu', title: 'Bengali essay', date: a(2) }], ['screen', { person: 'Lado', date: t, minutes: 45, limit: 90 }], ['screen', { person: 'Babu', date: t, minutes: 95, limit: 90 }],
    ['contact', { role: 'Plumber', title: 'Bapi da', phone: '98xxxxxx01' }], ['contact', { role: 'Family doctor', title: 'Dr. Sen', phone: '98xxxxxx03' }], ['whereis', { title: 'Spare house keys', place: 'Steel almirah, top drawer' }],
    ['budget', { title: 'Groceries', spent: 12400, limit: 15000 }], ['budget', { title: 'Fuel', spent: 5300, limit: 5000 }], ['care', { title: 'Tulsi', person: 'Lado', when: 'Water daily' }], ['recipe', { title: "Maa's chingri malai curry", person: 'Maa' }], ['kudos', { person: 'Maa', title: 'Thank you Babu for helping Nani', date: t }],
    ['cloth', { person: 'Papa', title: 'Light blue shirt', type: 'Shirt', state: 'Ready', photos: ['f/2.jpg'] }], ['cloth', { person: 'Papa', title: 'Navy sweater', type: 'Winter', season: 'Winter', state: 'To iron' }], ['cloth', { person: 'Maa', title: 'Green kurti', type: 'Kurta / kurti', state: 'Ready' }], ['cloth', { person: 'Babu', title: 'School trousers', type: 'Uniform', state: 'Outgrown' }],
    ['pack', { trip: 'Puri', person: 'Papa', title: '4 tees', done: true }], ['pack', { trip: 'Puri', person: 'Maa', title: 'Shawl' }], ['pack', { trip: 'Puri', person: 'All', title: 'Sunscreen' }],
    ['event', { title: 'Private: surprise gift for Maa', date: a(3), person: 'Papa', private: true }]
  ];
  for (const x of L) await FP.add(x[0], x[1]);
  for (let i = 1; i <= Number(t.slice(8)); i++) await FP.add('milk', { title: 'Milk', date: mon + '-' + String(i).padStart(2, '0'), litres: i % 6 === 0 ? 1.5 : i % 9 === 0 ? 0 : 1 });
  await FP.setSettings({ milkRate: 56, kitPlace: 'Red box, kitchen top shelf', pinHash: await FP.sha('fp:' + FP.S.family.id + ':1234') });
};
