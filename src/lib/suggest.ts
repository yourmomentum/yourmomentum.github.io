// Turns a yearly goal into this month's focus, this week's focus and three 20-minute slices.
// Rule-based so it is instant, free and works offline. `variant` gives alternative suggestions.

export type Plan = { area: string; month: string; week: string; steps: string[] }
type Rule = { area: string; match: RegExp; plans: (g: Ctx) => Omit<Plan, 'area'>[] }
type Ctx = { goal: string; num: number | null; money: string | null; monthName: string; monthsLeft: number }

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const per = (n: number, months: number) => Math.max(1, Math.ceil(n / Math.max(1, months)))

const RULES: Rule[] = [
  // First, so "Read the Bible" lands here and not under Learning.
  { area: 'Spirituality', match: /\b(spiritual\w*|pray|prays|prayers?|praying|faith|worship|bible|scriptures?|qur.?an|koran|torah|gita|devotionals?|church|mosque|synagogue|temple|gurdwara|ramadan|pilgrimage|hajj|umrah)\b/i, plans: () => [
    { month: 'Set aside 15 quiet minutes for your practice on most days', week: 'Make time for it on 4 days', steps: ['Choose a time and a quiet place for your practice', 'Spend 15 minutes in prayer, reading or reflection', 'Write down one thing you\u2019re grateful for and why'] },
    { month: 'Go deeper: follow one text, teaching or practice all month', week: 'Three sessions, with a short note after each', steps: ['Pick the text, teaching or practice to follow', 'Read or listen for 20 minutes and note what stood out', 'Find a gathering or person to share it with'] },
  ] },
  { area: 'Health', match: /\b(marathon|half[- ]?marathon|10k|5k|run|running|jog)\b/i, plans: (c) => [
    { month: /half/i.test(c.goal) ? 'Run 3 times a week, building the long run to 8 km' : /marathon/i.test(c.goal) ? 'Run 4 times a week, building the long run by 10% a week' : 'Run 3 times a week, mixing easy runs and one longer run', week: '3 runs, one of them your long run', steps: ['Pick a training plan that ends on race day', 'Book this week\u2019s runs into your calendar', 'Lay out your running kit for tomorrow'] },
    { month: 'Build the habit: 12 runs this month, no matter how short', week: 'Two easy runs and one longer one', steps: ['Do a 20-minute easy run or walk-jog', 'Find a race to enter and save the date', 'Check your shoes and order new ones if worn'] },
  ] },
  { area: 'Health', match: /\b(lose|weight|kg|lbs|stone|fit|fitness|gym|strength|healthy|health)\b/i, plans: () => [
    { month: 'Move 4 times a week and plan your meals every Sunday', week: '4 workouts and a simple meal plan', steps: ['Write a meal plan for the next 3 days', 'Do a 20-minute workout at home', 'Put tomorrow\u2019s workout in your calendar'] },
    { month: 'Swap one daily habit: walk after lunch or cut one snack', week: 'Walk 20 minutes on 5 days', steps: ['Take a 20-minute walk', 'Clear one unhealthy snack out of the cupboard', 'Log what you ate today'] },
  ] },
  { area: 'Finance', match: /\b(save|saving|savings|money|debt|budget|invest|£|\$|€|pension|financ)/i, plans: (c) => [
    { month: c.money && c.num ? `Put aside ${c.money.replace(/[\d,.]+/, String(per(c.num, c.monthsLeft)))} this month` : 'Reconcile this month\u2019s spending and set a savings amount', week: 'Review recurring subscriptions and bills', steps: ['Export last month of transactions', 'Cancel one subscription you don\u2019t use', 'Set up an automatic transfer to savings'] },
    { month: 'Build a simple monthly budget and stick to it', week: 'Track every purchase for 7 days', steps: ['List your fixed monthly costs', 'Set a weekly spending limit', 'Open a separate savings pot'] },
  ] },
  { area: 'Learning', match: /\b(read|reading|books?)\b/i, plans: (c) => {
    const books = c.num ?? 12, pm = per(books, c.monthsLeft)
    return [
      { month: `Finish ${pm} book${pm > 1 ? 's' : ''} this month`, week: `Read ${Math.max(60, Math.round((pm * 300) / 4 / 10) * 10)} pages`, steps: ['Read 20 pages', 'Pick your next book and get a copy', 'Put your phone in another room and read for 20 minutes'] },
      { month: 'Make reading a daily habit: 20 minutes every evening', week: 'Read on 5 evenings', steps: ['Write a shortlist of 5 books you want to read', 'Read 20 pages before bed', 'Join a book club or share a review'] },
    ]
  } },
  { area: 'Creative', match: /\b(write|writing|novel|book|blog|poem|screenplay|chapter)\b/i, plans: () => [
    { month: 'Write 4 times a week and finish one full chapter or piece', week: 'Four writing sessions of 20 minutes or more', steps: ['Write 300 words, no editing', 'Outline the next section in bullet points', 'Reread yesterday\u2019s pages and make one change'] },
    { month: 'Finish a complete first draft of the outline', week: 'Outline 3 sections', steps: ['Write a one-paragraph summary of the whole piece', 'List the main sections or chapters', 'Write the opening line'] },
  ] },
  { area: 'Career', match: /\b(launch|app|startup|business|website|product|side project|shop|brand|clients?|customers?|sales)\b/i, plans: () => [
    { month: 'Ship a first version and get it in front of 5 people', week: 'Finish the core feature and line up testers', steps: ['List the 5 must-have features', 'Message 5 people to ask for feedback', 'Write a one-line pitch'] },
    { month: 'Validate the idea: 10 conversations with potential users', week: 'Have 3 conversations', steps: ['Write 5 questions to ask potential users', 'Message 3 people you could interview', 'Write down what problem you solve, in one sentence'] },
  ] },
  { area: 'Career', match: /\b(job|career|promotion|interview|cv|resume|portfolio|role|hired|linkedin)\b/i, plans: () => [
    { month: 'Update your CV and apply to 8 roles', week: 'Polish your CV and send 2 applications', steps: ['Update the top third of your CV', 'Find 3 roles worth applying for', 'Message one person in a company you like'] },
    { month: 'Build your portfolio: finish 2 pieces you can show', week: 'Finish one portfolio piece', steps: ['Pick your strongest past project', 'Write a short case study paragraph', 'Update your LinkedIn headline'] },
  ] },
  { area: 'Learning', match: /\b(learn|language|spanish|french|german|italian|japanese|course|study|exam|degree|code|coding|programming|skill|certif)/i, plans: () => [
    { month: 'Study 4 times a week and finish one module or unit', week: 'Four 20-minute study sessions', steps: ['Do one 20-minute lesson', 'Review yesterday\u2019s notes or flashcards', 'Schedule this week\u2019s study sessions'] },
    { month: 'Practise daily for 15 to 20 minutes', week: 'Practise on 5 days', steps: ['Pick one course or resource and stick with it', 'Make 10 flashcards', 'Practise with a real example for 20 minutes'] },
  ] },
  { area: 'Wellbeing', match: /\b(calm|calmer|stress|anxi|mindful|meditat|sleep|rest|burnout|balance|happ|wellbeing|journal)/i, plans: () => [
    { month: 'Build a 10-minute daily wind-down routine', week: 'Wind down on 5 evenings and note how you feel', steps: ['Do a 10-minute breathing or meditation session', 'Write 3 lines in a journal', 'Set a phone-off time for tonight'] },
    { month: 'Protect one screen-free hour every day', week: 'Five screen-free hours', steps: ['Take a 20-minute walk without your phone', 'Write down what drained and what energised you today', 'Plan one restful thing for the weekend'] },
  ] },
  { area: 'Relationships', match: /\b(friend|family|partner|date|dating|relationship|kids|parents|social|network|community)\b/i, plans: () => [
    { month: 'Plan one meaningful catch-up every week', week: 'Reach out to 2 people', steps: ['Message one friend you haven\u2019t spoken to in a while', 'Put a catch-up in the calendar', 'Plan one thing to do together this month'] },
  ] },
  { area: 'Home', match: /\b(declutter|tidy|clean|organis|organiz|home|house|flat|garden|move|renovat|diy)\b/i, plans: () => [
    { month: 'Clear and organise one room this month', week: 'Tackle two areas of that room', steps: ['Clear one drawer or shelf', 'Fill one bag to donate or recycle', 'Make a list of what to fix or buy'] },
  ] },
]

const GENERIC = (): Omit<Plan, 'area'>[] => [
  { month: 'Define what done looks like and finish the first milestone', week: 'Write down 3 first steps and do one', steps: ['Write what "done" looks like in one sentence', 'List the 3 smallest first steps', 'Block 20 minutes tomorrow to start'] },
  { month: 'Spend 20 minutes on it 4 times a week', week: 'Four 20-minute sessions', steps: ['Do the smallest possible version of the first step', 'Tell one person about your goal', 'Decide how you\u2019ll measure progress'] },
]

export function suggestPlan(goal: string, variant = 0, now = new Date()): Plan {
  const m = goal.match(/([£$€])?\s?(\d[\d,.]*)\s?(k\b)?/i)
  let num: number | null = null, money: string | null = null
  if (m) {
    num = parseFloat(m[2].replace(/,/g, '')) * (m[3] ? 1000 : 1)
    if (m[1]) money = `${m[1]}${num}`
  }
  const ctx: Ctx = { goal, num, money, monthName: MONTHS[now.getMonth()], monthsLeft: now.getMonth() === 11 ? 12 : 12 - now.getMonth() }
  const rule = RULES.find((r) => r.match.test(goal))
  const plans = rule ? rule.plans(ctx) : GENERIC()
  const p = plans[variant % plans.length]
  return { area: rule?.area ?? 'Life', ...p }
}

export const variantCount = (goal: string) => { const r = RULES.find((x) => x.match.test(goal)); return r ? r.plans({ goal, num: 1, money: null, monthName: '', monthsLeft: 12 }).length : 2 }
