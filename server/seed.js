// Run with: npm run seed
// Wipes the database and fills it with realistic demo data.
import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Department from './models/Department.js';
import Complaint from './models/Complaint.js';
import Feedback from './models/Feedback.js';
import Counter from './models/Counter.js';
import { dueDateFor } from './utils/sla.js';

const DAY = 86400000;
const ago = (days, hours = 0) => new Date(Date.now() - days * DAY + hours * 3600000);

const departmentsData = [
  { name: 'Roads & Infrastructure', description: 'Road repair, potholes, footpaths and public works.', contactEmail: 'roads@civicdesk.test', contactPhone: '020-5550-1001' },
  { name: 'Water Supply', description: 'Drinking water supply, pipeline leaks and pressure issues.', contactEmail: 'water@civicdesk.test', contactPhone: '020-5550-1002' },
  { name: 'Solid Waste Management', description: 'Garbage collection, dumping and street cleaning.', contactEmail: 'waste@civicdesk.test', contactPhone: '020-5550-1003' },
  { name: 'Electrical & Street Lighting', description: 'Streetlights, poles and public electrical fixtures.', contactEmail: 'electrical@civicdesk.test', contactPhone: '020-5550-1004' },
  { name: 'Drainage & Sanitation', description: 'Sewers, stormwater drains and sanitation facilities.', contactEmail: 'drainage@civicdesk.test', contactPhone: '020-5550-1005' },
];
const categoryToDept = {
  'Potholes & Roads': 'Roads & Infrastructure',
  'Public Property Damage': 'Roads & Infrastructure',
  'Water Supply': 'Water Supply',
  'Garbage Collection': 'Solid Waste Management',
  Streetlights: 'Electrical & Street Lighting',
  'Drainage & Sanitation': 'Drainage & Sanitation',
};

const officersData = [
  { name: 'Rahul Deshmukh', email: 'rahul.deshmukh@civicdesk.test', dept: 'Roads & Infrastructure', designation: 'Junior Engineer', phone: '9822000011' },
  { name: 'Sneha Kulkarni', email: 'sneha.kulkarni@civicdesk.test', dept: 'Water Supply', designation: 'Section Officer', phone: '9822000012' },
  { name: 'Imran Shaikh', email: 'imran.shaikh@civicdesk.test', dept: 'Solid Waste Management', designation: 'Sanitary Inspector', phone: '9822000013' },
  { name: 'Pooja Patil', email: 'pooja.patil@civicdesk.test', dept: 'Electrical & Street Lighting', designation: 'Assistant Engineer', phone: '9822000014' },
  { name: 'Vikas More', email: 'vikas.more@civicdesk.test', dept: 'Drainage & Sanitation', designation: 'Junior Engineer', phone: '9822000015' },
];

const citizensData = [
  { name: 'Anita Joshi', email: 'anita@civicdesk.test', phone: '9890011001', address: 'Sector 27, Nigdi, Pimpri-Chinchwad' },
  { name: 'Rohan Mehta', email: 'rohan@civicdesk.test', phone: '9890011002', address: 'Pimple Saudagar, Pune' },
  { name: 'Farah Khan', email: 'farah@civicdesk.test', phone: '9890011003', address: 'Kasarwadi, Pimpri-Chinchwad' },
  { name: 'Suresh Gaikwad', email: 'suresh@civicdesk.test', phone: '9890011004', address: 'Akurdi, Pimpri-Chinchwad' },
];

// [title, description, category, location, priority, status, daysAgo, citizenIndex, hasFeedback(rating)]
const complaintsData = [
  ['Large pothole near Nigdi bus stop', 'A deep pothole has formed on the service road near the bus stop. Two-wheelers swerve into traffic to avoid it, especially after dark.', 'Potholes & Roads', 'Nigdi Bus Stop, Pune-Mumbai Road', 'High', 'Resolved', 152, 0, 5],
  ['No water supply for three days', 'Our society in Sector 27 has had no municipal water since Monday. Tankers are costing residents heavily.', 'Water Supply', 'Sector 27, Nigdi', 'High', 'Resolved', 128, 0, 4],
  ['Garbage not collected on 5th Lane', 'The collection vehicle has skipped our lane for over a week. Waste is piling up near the corner and attracting stray dogs.', 'Garbage Collection', '5th Lane, Pimple Saudagar', 'Medium', 'Resolved', 105, 1, 4],
  ['Streetlights off on Kasarwadi flyover', 'Six consecutive streetlights on the flyover approach are not working, making the stretch unsafe at night.', 'Streetlights', 'Kasarwadi Flyover', 'High', 'Resolved', 66, 2, 5],
  ['Blocked storm drain floods road', 'The storm drain outside the school gate is choked with plastic and floods the road after even light rain.', 'Drainage & Sanitation', 'Near Akurdi Railway Station', 'High', 'Resolved', 58, 3, 3],
  ['Broken footpath tiles near market', 'Several footpath tiles are broken and uneven. Senior citizens have tripped here twice.', 'Public Property Damage', 'Pimple Saudagar Market Road', 'Low', 'Resolved', 51, 1, null],
  ['Water pipeline leaking on main road', 'A pipeline joint has been leaking for days and a stream of clean water is running into the gutter.', 'Water Supply', 'Chinchwad Station Road', 'Medium', 'Resolved', 44, 2, 5],
  ['Overflowing public dustbin', 'The public dustbin at the market entrance overflows daily and the smell is spreading to nearby shops.', 'Garbage Collection', 'Akurdi Market', 'Medium', 'Resolved', 38, 3, null],
  ['Damaged road after pipeline work', 'The road was dug up for pipeline work a month ago and never restored. Rainwater collects in the trench.', 'Potholes & Roads', 'Wakad Road, near Datta Mandir', 'High', 'In Progress', 30, 0, null],
  ['Streetlight pole leaning dangerously', 'A streetlight pole in our lane is leaning heavily after a vehicle hit it. It could fall on pedestrians.', 'Streetlights', 'Lane 4, Kasarwadi', 'High', 'In Progress', 22, 2, null],
  ['Sewage overflow near apartment gate', 'Sewage is overflowing from a manhole near the gate of our apartment building and flowing onto the road.', 'Drainage & Sanitation', 'Sangvi Phata', 'High', 'In Progress', 19, 1, null],
  ['Low water pressure in the evenings', 'Water pressure drops to a trickle between 6 and 9 pm, and upper floors get nothing at all.', 'Water Supply', 'Sector 27, Nigdi', 'Medium', 'Assigned', 14, 0, null],
  ['Garbage dumped on vacant plot', 'People are dumping household and construction waste on the vacant plot behind our colony. Request regular clearing.', 'Garbage Collection', 'Behind Shiv Colony, Bhosari', 'Medium', 'Assigned', 12, 3, null],
  ['Pothole cluster on Akurdi link road', 'A cluster of potholes about 50 metres long has formed after the monsoon. Vehicles are slowing to a crawl.', 'Potholes & Roads', 'Akurdi Link Road', 'Medium', 'Assigned', 11, 3, null],
  ['Park bench and swing broken', 'Several benches and two swings in the children\'s park are broken and have sharp edges.', 'Public Property Damage', 'Sai Garden, Pimple Saudagar', 'Low', 'Under Review', 8, 1, null],
  ['Streetlight flickering all night', 'The streetlight outside house number 14 flickers all night and has been like this for two weeks.', 'Streetlights', 'Lane 2, Pimple Saudagar', 'Low', 'Under Review', 7, 1, null],
  ['Open drain without cover near school', 'A 10-metre stretch of open drain next to the school has no cover. Children walk right beside it.', 'Drainage & Sanitation', 'Near Vidya Mandir School, Nigdi', 'High', 'Under Review', 6, 0, null],
  ['Garbage truck skipping Kasarwadi lane', 'The garbage truck has stopped coming to our lane for the last 10 days.', 'Garbage Collection', 'Lane 7, Kasarwadi', 'Medium', 'Submitted', 4, 2, null],
  ['Water meter not working', 'Our society water meter has stopped working and we are being charged an estimated bill.', 'Water Supply', 'Akurdi Gaothan', 'Low', 'Submitted', 3, 3, null],
  ['Huge pothole outside hospital', 'A large pothole right outside the hospital entrance is a danger to ambulances and patients.', 'Potholes & Roads', 'Chinchwad, Near Aditya Birla Hospital', 'High', 'Submitted', 2, 2, null],
  ['Loud public address system misuse', 'Please check a mobile tower noise issue near our building.', 'Other', 'Bhosari MIDC', 'Low', 'Rejected', 40, 3, null],
  ['Duplicate: pothole at Nigdi stop', 'Pothole near Nigdi bus stop (already reported).', 'Potholes & Roads', 'Nigdi Bus Stop', 'Medium', 'Rejected', 118, 1, null],
  ['Dead tree branch hanging over road', 'A large dead branch is hanging over the road and could fall on vehicles during strong winds.', 'Public Property Damage', 'Wakad, Near Bhumkar Chowk', 'Medium', 'Submitted', 1, 0, null],
  ['Streetlights not turning on at dusk', 'The entire lane stays dark until late evening because the streetlights come on very late.', 'Streetlights', 'Pimple Gurav Main Road', 'Medium', 'Assigned', 5, 1, null],
];

const resolutionNotes = [
  'Issue inspected and fixed by the field team. Area cleaned and verified on site.',
  'Repair work completed. Supply restored and tested with the residents.',
  'Collection schedule corrected and backlog cleared by the sanitation crew.',
];

async function run() {
  await connectDB();
  await Promise.all([User.deleteMany(), Department.deleteMany(), Complaint.deleteMany(), Feedback.deleteMany(), Counter.deleteMany()]);

  const departments = await Department.insertMany(departmentsData);
  const deptByName = Object.fromEntries(departments.map((d) => [d.name, d]));

  const admin = await User.create({ name: 'CivicDesk Admin', email: 'admin@civicdesk.test', password: 'Admin@123', role: 'admin', phone: '9890000000' });

  const officers = [];
  for (const o of officersData)
    officers.push(await User.create({ name: o.name, email: o.email, password: 'Officer@123', role: 'officer', phone: o.phone, designation: o.designation, department: deptByName[o.dept]._id }));
  const officerByDept = Object.fromEntries(officers.map((o) => [String(o.department), o]));

  const citizens = [];
  for (const c of citizensData) citizens.push(await User.create({ ...c, password: 'Citizen@123', role: 'citizen' }));

  // Oldest complaints first so IDs increase with time
  const sorted = [...complaintsData].sort((a, b) => b[6] - a[6]);
  let seq = 0;
  let feedbackCount = 0;
  for (const [title, description, category, location, priority, status, days, ci, rating] of sorted) {
    seq += 1;
    const citizen = citizens[ci];
    const dept = deptByName[categoryToDept[category]];
    const officer = dept ? officerByDept[String(dept._id)] : null;
    const assigned = ['Assigned', 'In Progress', 'Resolved'].includes(status);

    const history = [{ status: 'Submitted', remarks: 'Complaint submitted', updatedBy: citizen._id, at: ago(days) }];
    const step = (s, remarks, who, offsetH) => history.push({ status: s, remarks, updatedBy: who._id, at: ago(days, offsetH) });
    if (status !== 'Submitted') step('Under Review', 'Complaint is being reviewed by the grievance cell', admin, 5);
    if (assigned) step('Assigned', `Assigned to ${dept.name} – Officer ${officer.name}`, admin, 20);
    if (['In Progress', 'Resolved'].includes(status)) step('In Progress', 'Field team has started work on the issue', officer, 48);
    let resolutionRemarks = '';
    let resolvedAt;
    if (status === 'Resolved') {
      resolutionRemarks = resolutionNotes[seq % resolutionNotes.length];
      resolvedAt = ago(Math.max(days - 6, 0));
      history.push({ status: 'Resolved', remarks: resolutionRemarks, updatedBy: officer._id, at: resolvedAt });
    }
    if (status === 'Rejected') step('Rejected', title.startsWith('Duplicate') ? 'Duplicate of an existing complaint' : 'This request falls outside municipal jurisdiction', admin, 30);

    const pcLocations = [
      [18.6512, 73.7680], [18.5980, 73.7890], [18.6067, 73.8210], [18.6280, 73.8070],
      [18.6420, 73.7710], [18.5970, 73.8030], [18.6305, 73.7800], [18.6220, 73.8170],
      [18.5910, 73.7790], [18.6380, 73.8000], [18.6190, 73.7880], [18.6550, 73.8120],
    ];
    const point = pcLocations[(seq - 1) % pcLocations.length];
    const createdAt = ago(days);
    const complaint = await Complaint.create({
      complaintId: `CD-${new Date().getFullYear()}-${String(seq).padStart(5, '0')}`,
      title, description, category, location, priority, status, history, resolutionRemarks, resolvedAt,
      ...(seq % 3 !== 0 ? { coordinates: { lat: point[0], lng: point[1] } } : {}),
      dueDate: dueDateFor(category, priority, createdAt),
      citizen: citizen._id,
      department: assigned ? dept._id : null,
      officer: assigned ? officer._id : null,
      createdAt,
    });

    if (rating) {
      feedbackCount += 1;
      await Feedback.create({
        complaint: complaint._id,
        citizen: citizen._id,
        rating,
        comment: rating >= 4 ? 'Quick response and the issue was fixed properly. Thank you!' : 'Resolved, but it took longer than expected.',
      });
    }
  }
  await Counter.create({ _id: 'complaint', seq });

  console.log(`Seeded: ${departments.length} departments, ${officers.length} officers, ${citizens.length} citizens, ${seq} complaints, ${feedbackCount} feedback`);
  console.log('\nDemo logins');
  console.log('  Admin   : admin@civicdesk.test / Admin@123');
  console.log('  Officer : rahul.deshmukh@civicdesk.test / Officer@123');
  console.log('  Citizen : anita@civicdesk.test / Citizen@123');
  await mongoose.disconnect();
}

run().catch(async (e) => {
  console.error(e);
  await mongoose.disconnect();
  process.exit(1);
});
