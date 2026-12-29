// Sample content used by every demo: a made-up company handbook.
const Corpus = (() => {
  const DOC = `# Brightleaf Employee Handbook

## Annual leave
Full-time employees get 24 days of paid annual leave each year. Up to 5 unused days can be carried over to the next year. Leave requests must be submitted two weeks in advance through the HR portal.

## Medical leave
Employees can take up to 12 days of paid medical leave per year. A doctor's certificate is required for absences longer than three consecutive days. Medical leave cannot be carried over.

## Travel expenses
Travel expenses are reimbursed within 30 days. Submit receipts using Form HR-27 within one month of the trip. Meals during client visits are covered up to a daily limit.

## IT support
If your laptop stops working, raise a ticket on the IT helpdesk. Replacement laptops are issued within two working days. Never share your password, even with IT staff.`;

  // Search corpus: smaller pieces of the same handbook, with metadata.
  const CORPUS = [
    { id: 'c1', sec: 'Annual leave', dept: 'HR', text: 'Full-time employees get 24 days of paid annual leave each year.' },
    { id: 'c2', sec: 'Annual leave', dept: 'HR', text: 'Up to 5 unused days can be carried over to the next year.' },
    { id: 'c3', sec: 'Annual leave', dept: 'HR', text: 'Leave requests must be submitted two weeks in advance through the HR portal.' },
    { id: 'c4', sec: 'Medical leave', dept: 'HR', text: 'Employees can take up to 12 days of paid medical leave per year.' },
    { id: 'c5', sec: 'Medical leave', dept: 'HR', text: "A doctor's certificate is required for absences longer than three consecutive days." },
    { id: 'c11', sec: 'Medical leave', dept: 'HR', text: 'Medical leave cannot be carried over.' },
    { id: 'c6', sec: 'Travel expenses', dept: 'Finance', text: 'Travel expenses are reimbursed within 30 days.' },
    { id: 'c7', sec: 'Travel expenses', dept: 'Finance', text: 'Submit receipts using Form HR-27 within one month of the trip.' },
    { id: 'c8', sec: 'Travel expenses', dept: 'Finance', text: 'Meals during client visits are covered up to a daily limit.' },
    { id: 'c9', sec: 'IT support', dept: 'IT', text: 'If your laptop stops working, raise a ticket on the IT helpdesk.' },
    { id: 'c10', sec: 'IT support', dept: 'IT', text: 'Never share your password, even with IT staff.' },
  ];

  // Toy "embedding model": each known word pushes the vector along some meaning directions.
  // Real models learn this from billions of sentences; here it is hand-written so it is easy to inspect.
  const DIMS = ['time off', 'health', 'money', 'travel', 'computers', 'security', 'duration', 'paperwork', 'food', 'people'];
  const W = (o) => o;
  const LEX = {
    leave: W({ 0: 1 }), holiday: W({ 0: 1 }), holidays: W({ 0: 1 }), vacation: W({ 0: 1 }), annual: W({ 0: 0.7, 6: 0.3 }),
    off: W({ 0: 0.6 }), absence: W({ 0: 0.7, 1: 0.3 }), absences: W({ 0: 0.7, 1: 0.3 }), unused: W({ 0: 0.6 }),
    carried: W({ 0: 0.6 }), carry: W({ 0: 0.6 }), break: W({ 0: 0.5 }),
    medical: W({ 1: 1 }), sick: W({ 1: 1, 0: 0.4 }), sickness: W({ 1: 1 }), ill: W({ 1: 1 }), illness: W({ 1: 1 }), unwell: W({ 1: 1 }),
    doctor: W({ 1: 1 }), "doctor's": W({ 1: 1 }), certificate: W({ 7: 1 }), health: W({ 1: 1 }), fever: W({ 1: 1 }),
    hospital: W({ 1: 1 }),
    expenses: W({ 2: 1 }), expense: W({ 2: 1 }), reimbursed: W({ 2: 1 }), reimburse: W({ 2: 1 }), reimbursement: W({ 2: 1 }),
    money: W({ 2: 1 }), paid: W({ 2: 0.4, 0: 0.2 }), pay: W({ 2: 1 }), salary: W({ 2: 1 }), receipts: W({ 2: 0.6, 7: 0.4 }),
    receipt: W({ 2: 0.6, 7: 0.4 }), refund: W({ 2: 1 }), covered: W({ 2: 0.7 }), limit: W({ 2: 0.5 }), claim: W({ 2: 0.7, 7: 0.3 }),
    cost: W({ 2: 1 }), costs: W({ 2: 1 }),
    travel: W({ 3: 1 }), trip: W({ 3: 1 }), flight: W({ 3: 1 }), client: W({ 3: 0.6, 9: 0.4 }), visits: W({ 3: 0.8 }),
    hotel: W({ 3: 1 }), customer: W({ 3: 0.6, 9: 0.4 }), taxi: W({ 3: 1 }),
    laptop: W({ 4: 1 }), laptops: W({ 4: 1 }), computer: W({ 4: 1 }), it: W({ 4: 0.8 }), helpdesk: W({ 4: 0.8, 7: 0.2 }),
    ticket: W({ 4: 0.5, 7: 0.5 }), broken: W({ 4: 0.7 }), working: W({ 4: 0.4 }), stops: W({ 4: 0.4 }), replacement: W({ 4: 0.6 }),
    screen: W({ 4: 1 }), crashed: W({ 4: 0.8 }), wifi: W({ 4: 1 }),
    password: W({ 5: 1 }), share: W({ 5: 0.5 }), login: W({ 5: 0.7, 4: 0.3 }), security: W({ 5: 1 }), hacked: W({ 5: 1 }),
    days: W({ 6: 0.8 }), day: W({ 6: 0.8 }), year: W({ 6: 0.8 }), years: W({ 6: 0.8 }), weeks: W({ 6: 0.8 }), week: W({ 6: 0.8 }),
    month: W({ 6: 0.8 }), consecutive: W({ 6: 0.7 }), daily: W({ 6: 0.4, 2: 0.2 }), advance: W({ 6: 0.5 }), long: W({ 6: 0.5 }),
    many: W({ 6: 0.3 }),
    request: W({ 7: 1 }), requests: W({ 7: 1 }), submit: W({ 7: 1 }), submitted: W({ 7: 1 }), form: W({ 7: 1 }),
    portal: W({ 7: 0.7, 4: 0.3 }), raise: W({ 7: 0.6 }), required: W({ 7: 0.6 }), issued: W({ 7: 0.4 }), apply: W({ 7: 1 }),
    hr: W({ 7: 0.5, 9: 0.5 }),
    meals: W({ 8: 1 }), meal: W({ 8: 1 }), lunch: W({ 8: 1 }), food: W({ 8: 1 }), dinner: W({ 8: 1 }),
    employees: W({ 9: 1 }), employee: W({ 9: 1 }), staff: W({ 9: 1 }), 'full-time': W({ 9: 0.7, 6: 0.3 }), manager: W({ 9: 1 }),
    team: W({ 9: 1 }),
  };

  const STOP = new Set(('a an the of to in on for and or is are be can do does i my me you your we our it\'s get got ' +
    'how what when who which with by at as up if than then this that these those from into must will even any ' +
    'there their them too very about over under should would could have has had not no yes').split(' '));

  return { DOC, CORPUS, DIMS, LEX, STOP };
})();
if (typeof module !== 'undefined') module.exports = Corpus;
