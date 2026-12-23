// Persuasive texts for argument analysis practice (roadmap job C). Every text here is written by
// Study Club: invented writers, places and publications, on calm everyday issues. No set texts,
// VCAA exam material, study guides or real people. All are DRAFTS until Nimesh (and an English
// teacher) approve them; only approved texts would ever be shown to students.

export type PersuasiveText = {
  id: string;
  status: "draft" | "approved";
  title: string;
  // The background box an exam piece comes with: who wrote it, where and when, and for whom.
  background: string;
  form: string; // opinion piece, speech, letter...
  body: string; // paragraphs separated by blank lines
};

export const TEXTS: PersuasiveText[] = [
  {
    id: "car-park-garden",
    status: "draft",
    title: "Give the car park back to the people",
    background:
      "The Riverbend Council is deciding what to do with the Station Street car park, which closes for resurfacing next year. Local resident and retired engineer Helen Marchetti wrote this opinion piece for the community newspaper, the Riverbend Courier, in the week before the council's vote.",
    form: "Opinion piece",
    body: `Every weekday at 9 am, the Station Street car park is full. By 9.30 it is silent: two hundred and forty spaces of grey bitumen, baking in the sun, waiting for the commuters to come back. This is the beating heart of our town centre, and we have given it to parked cars.

Next month our councillors will decide whether to resurface it, at a cost of $1.8 million, or to try something braver. I urge them to be brave. Turn half of the car park into a community garden and a weekend market square, and keep the other half for the people who genuinely need to drive.

The council's own survey tells the story. Fewer than one in three spaces is used after 10 am. Meanwhile, the waiting list for a plot at the Riverbend Community Garden has grown to eighty-three households, some of whom have waited four years. Families in the new flats on Albert Road have no backyard at all. We are rationing soil while we hand out bitumen for free.

Critics will say that shoppers need parking. They are right, and nobody is proposing to take it away. The remaining one hundred and twenty spaces would still sit empty for most of the day. And towns like Wattle Creek and Mount Ellery have shown that a lively market square brings more people into the shops, not fewer. People who come to buy tomatoes stay for coffee.

There is also the matter of heat. Last February, a thermometer left on the car park surface read 61 degrees. Trees and garden beds would cool the whole block. Our grandchildren will not thank us for another acre of black asphalt.

I spent forty years building roads and bridges. I know the value of infrastructure. But infrastructure is not only concrete; it is anything that helps a community work. A shared garden, where a retired engineer can teach a nine-year-old how to plant beans, is infrastructure too.

Councillors, the car park will be closed for resurfacing anyway. Before you pour new bitumen over the question, ask yourselves: what kind of town centre do we want to hand on? Give the car park back to the people.`,
  },
  {
    id: "library-hours",
    status: "draft",
    title: "Open the doors until six",
    background:
      "At Kingfisher Bay Secondary College, the library closes at 3.40 pm, ten minutes after classes end. The school council is reviewing the library's hours. Student representative Aarav Lindqvist gave this speech at a whole-school assembly, with parents and school council members present.",
    form: "Speech",
    body: `Good morning, everyone. Can I ask you to do something for me? If you have ever needed a quiet place to study after school and couldn't find one, please raise your hand.

Look around. That's most of this hall.

At 3.40 every afternoon, ten minutes after the final bell, the library locks its doors. Ten minutes. That is barely enough time to return a book, let alone finish an assignment. And yet the library is the one place in this school built for exactly the work we are asked to do at home.

Not everyone has a quiet home. Some of us share a bedroom with two younger brothers. Some of us have parents working night shifts who need to sleep. Some of us have unreliable internet, or no laptop of our own. When the library closes, those students don't stop needing to study. They just have nowhere to do it.

I'm asking the school council for something simple: keep the library open until 6 pm, four days a week. Last term the student representative council ran a survey. Of the 412 students who answered, 287 said they would use the library after school at least once a week. That is not a handful of keen Year 12s. That is a whole community asking to learn.

Some people will ask about cost. It's a fair question. But we are not asking for a new building or new computers. We are asking for the lights to stay on and for one staff member, or a roster of volunteer parents, to supervise. Several parents have already put their names down. Compare that with what it costs a student to fall behind.

Others will say students should go home and rest. We agree that rest matters. But for many of us, home is not where the rest is. A calm, warm room with a desk and a librarian who can help us find a source is not extra pressure. It is support.

Our school motto is "Every learner, every day". At the moment, it should say "Every learner, every day, until 3.40". Let's change that. Let's open the doors until six.

Thank you.`,
  },
];

export function findText(id: string): PersuasiveText | null {
  return TEXTS.find((t) => t.id === id) ?? null;
}
