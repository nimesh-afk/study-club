# Feynman step: design for review

**Status:** Nimesh approved this design on 18 December 2026, and part 1 is built (`src/lib/explain/`). It goes live only after his yes to the database change, the AI prompt and the privacy wording. Part 2 isn't started.

## The idea
A student who can explain a topic in their own words understands it. After a topic is **Secure**, the app invites them to teach it. A good explanation moves the topic to **Explained**, a stage that already exists.

## Part 1: no recording, no new service
1. On a Secure topic the student sees "Teach this topic" and one prompt, such as "Explain this to a Year 10 student".
2. They type, or use the microphone button on their own keyboard. The app only ever receives text.
3. The AI compares the text with the topic's approved key points: covered, partly covered or missing, and any wrong statement. It uses only those key points.
4. The student sees what they explained well, up to two things to add, and one follow-up question. They can try again straight away.
5. Passing uses the rule the notes check already uses: at least 80% of key points covered ("partly" counts half), and no wrong statement about a key point.

**Why text first:** it tests whether students use the step at all, costs little, and needs no speech service. Dictation is done by the device, under that device's own settings. Some devices send speech to their maker to turn it into text, so the privacy page should say so.

## Safety and privacy
- Every call goes through `src/lib/ai/client.ts`: safety prompt, monthly budget, daily limit for each student.
- The distress rule for quiz marking applies, with `safety_flags` source `explain`. Psychology topics need the same care as in quizzes: a course answer about stress isn't a flag, and a student's own distress is.
- The screen says that an AI checks it, not a person.
- Mentors can read explanations. Parents see only that a topic is Explained, as with quiz answers.
- Open question: how long explanations are kept. Suggested: delete the text after 30 days and keep the result, like notes photos.

## Data
One new table, `explanations`: student, topic, text, result for each key point, passed, times, and when the text was deleted. Only server code writes it. The student, their linked mentors and admins can read it. `safety_flags` needs one more allowed source.

## Cost
One short AI call for each try. Measure it on the test account before students get it. It counts towards the same monthly limit, and the app already stops AI features when the limit is reached.

## Part 2: recorded voice
Only if part 1 is used. It needs a speech-to-text service, which means children's voices go to another company. Before choosing one: where audio is processed, whether it is kept or used for training, whether the service allows users under 18, how well it copes with words such as "Le Chatelier", and the price for each minute. The student would always see and fix the text before it is checked, and no audio would be kept.

## Choices made (18 December 2026)
- Offered only when a topic is Secure. The text and the AI's comments are deleted after 30 days; the result for each key point stays.
- The key points aren't shown while the student writes, and repeating their wording counts as "partly" at most.
- Once a topic is Explained it stays Explained, even if its review cards go overdue (this is how the stage already worked).
- If the AI declines to read an explanation, the app shows where to get help and raises a flag, because that can be a sign of distress.
- Mentors can read explanations but can't change the result yet.
