export const GUIDES = [
  { path: 'choose-your-first-ai', title: 'Which AI should I use first?', line: 'Choose one, use it for two weeks, then decide.', body: [
    ['Start with the place where you already work', 'If your office uses Microsoft 365, try Copilot. If you live in Gmail and Google Docs, try Gemini. If you write long texts, try Claude. If you want a bit of everything, try ChatGPT. All four let you begin without paying.'],
    ['Give it real work', 'Do not ask it for a poem about cats. Give it the email you do not want to write, the report you do not understand or the plan that is not clear. After two weeks you know if it saves you time.'],
    ['Pay only when you hit the wall', 'Pay when the free limit stops you every week, not before. One paid assistant that you use each day is better than five that you forgot to cancel.'],
    ['Write down three jobs', 'My rule: name three jobs that the AI does for you each week. If you cannot name three, you do not need the paid plan yet.']] },
  { path: 'how-to-ask-ai', title: 'How to ask AI, so that it answers well', line: 'Tell it who, what, for whom, and what a good answer looks like.', body: [
    ['Speak to it like a new colleague', 'A new colleague is clever but knows nothing about your work. So give the background. “Write an email” is a bad order. “Write a short email to a customer whose order is three days late. We are sorry, and it arrives on Friday” is a good one.'],
    ['Show one example', 'If you have an old email or report that you like, paste it and say “use this style”. One example does more than ten rules.'],
    ['Say what you do not want', 'Give the length, the language and the limits. “At most 120 words. Simple English. Do not promise a refund.”'],
    ['Let it ask you', 'End with: “Before you answer, ask me up to three questions if something is not clear.” This one sentence saves the most time.'],
    ['Then correct it', 'The first answer is a draft. Say what is wrong and let it try again. If the chat gets confused, open a new one and begin with what you learned.']] },
  { path: 'keep-work-data-safe', title: 'What you must never paste into AI', line: 'If you would not put it on a postcard, do not paste it.', body: [
    ['The list', 'Passwords and keys. Card and bank numbers. Passport and identity numbers. Health information. Other people’s private details. Contracts and numbers that your company calls confidential.'],
    ['Know which account is open', 'Many companies pay for an AI with a contract that protects their data. Your private account usually has different rules. Ask your IT team which AI is allowed. It is a boring question that can save your job.'],
    ['Take the names out', 'Write “Customer A” and “the supplier” in place of real names. The advice will be just as good.'],
    ['Look at the settings', 'Most assistants have a setting that decides if your chats help to train the next model. Find it once, choose, and sleep well.'],
    ['For real secrets, stay at home', 'With tools such as LM Studio, Jan or Ollama, an open model runs on your own computer. Check that you did not choose a cloud model by mistake.']] },
  { path: 'check-ai-answers', title: 'How to catch AI when it is wrong', line: 'It does not lie. It guesses with a very confident face.', body: [
    ['Know where it fails', 'Be most careful with numbers, dates, names, quotes, laws, medicine, and anything that happened recently.'],
    ['Ask for the source, then open it', 'An AI can give a link that does not exist, or a real link that says something else. Click it. Find the sentence.'],
    ['Ask again, from the other side', 'Open a new chat and say: “Here is an answer. What could be wrong with it?” A fresh chat is a better critic than the one that wrote it.'],
    ['Do one small calculation yourself', 'If there is a table, check one row by hand. If one row is wrong, check all of them.'],
    ['Some questions need a person', 'For your health, your rights and your money, use AI to prepare good questions. Then ask a doctor, a lawyer or an adviser.']] },
  { path: 'code-with-ai', title: 'Everybody writes code with AI. How do you do it well?', line: 'The AI types fast. You are still the one who signs.', body: [
    ['Small jobs, clear end', 'Ask for one change at a time and say how you will know that it works. “Add a date filter to this list, and a test for an empty result” is better than “improve this page”.'],
    ['Save before each big change', 'Commit your work in Git first. When the AI takes a wrong turn, you go back in one second. You do not have to argue with it.'],
    ['Read it like the work of a new colleague', 'Look first at logins, payments, deletes and anything that touches customer data. If you cannot explain a line, do not ship it. Ask what it does.'],
    ['Let tests be the judge', 'Ask for the test first, and see it fail. Then ask for the code. Check that the AI did not change the test to make it pass.'],
    ['Keep the secrets out', 'No passwords and keys in the code or in the chat. Check that a new package really exists and is well known before you install it. AI sometimes invents names.'],
    ['Put a limit on the bill', 'If you pay for use, set a monthly limit in the account on the first day. An agent that runs in a circle all night is an expensive pet. Our page <a href="/bill/">Your AI bill</a> shows if a subscription is cheaper for you.']] },
  { path: 'stop-paying-for-ai', title: 'Stop paying for five AI tools', line: 'The tool that you do not open is the most expensive one.', body: [
    ['Make the list tonight', 'Open your card statement. Write down each AI tool, its price, and the last day you used it. Many people find one that they forgot.'],
    ['Look for doubles', 'The big assistants now write, search, read files and make images. A special tool must be much better at its one job to earn its place.'],
    ['Pay by the month', 'New AI tools arrive every week, and the best one can change. A yearly plan is cheaper only if you still use it in December.'],
    ['Try the open ones', 'For simple work, an open model on your own computer costs nothing per month. It is slower, and it never sends you a price increase.']] },
  { path: 'ai-at-work', title: 'How to start with AI in a small company', line: 'One boring job, one person, one month.', body: [
    ['Pick the most boring job', 'Look for work that happens every day, follows the same steps and has a clear right answer. Sorting requests, copying invoice data and answering common questions are good first jobs.'],
    ['Measure before you change', 'Count how many minutes it takes today and how many mistakes happen. Without this number, nobody will know later if the AI helped.'],
    ['Keep a person at the end', 'For the first month, a person approves each result. Write down each mistake. This list tells you if you can trust it.'],
    ['Write one page of rules', 'Which tools are allowed, which data is not, and who to ask. One page. If it is longer, nobody reads it.'],
    ['Then do the second job', 'A small success that people can see is worth more than a big plan that nobody finished.']] },
];
