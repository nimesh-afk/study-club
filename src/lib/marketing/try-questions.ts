// The questions on the students' page (/try): three for each subject, written for
// that page. None are from past exams or textbooks (docs/MARKETING.md, rule 7).
export type TryQuestion = { q: string; options: [string, string, string, string]; right: 0 | 1 | 2 | 3; why: string };

export const TRY_QUESTIONS: Record<string, TryQuestion[]> = {
  BIOL34: [
    {
      q: "One base in a gene changes, but the protein it makes stays exactly the same. How?",
      options: [
        "The ribosome fixes the mistake as it reads",
        "The protein is made from the other DNA strand",
        "The new codon codes for the same amino acid",
        "Only the RNA changes, never the DNA",
      ],
      right: 2,
      why: "Most amino acids have more than one codon, so some changes make no difference to the protein.",
    },
    {
      q: "You run DNA through a gel. Which pieces end up closest to where they started?",
      options: ["The longest ones", "The shortest ones", "The ones with the most A and T", "The ones cut last"],
      right: 0,
      why: "Long pieces get through the gel slowly. Short ones slip through and go further.",
    },
    {
      q: "A baby gets a vaccine. What kind of immunity does the baby build?",
      options: ["Natural active", "Artificial active", "Natural passive", "Artificial passive"],
      right: 1,
      why: "The baby makes its own antibodies and memory cells, so it's active. It came from a vaccine, so it's artificial.",
    },
  ],
  CHEM34: [
    {
      q: "A reaction is already at equilibrium, and you add a catalyst. What happens to the amount of product?",
      options: ["It goes up", "It goes down", "It goes up, then back down", "It stays the same"],
      right: 3,
      why: "A catalyst speeds up the forward and reverse reactions equally. You'd get to equilibrium sooner, but it's the same equilibrium.",
    },
    {
      q: "What is the oxidation number of Mn in MnO4^−?",
      options: ["+4", "+7", "+8", "−1"],
      right: 1,
      why: "Each O is −2, which makes −8. The ion's charge is −1, so Mn has to be +7.",
    },
    {
      q: "In a galvanic cell, where does oxidation happen?",
      options: ["At the anode", "At the cathode", "In the salt bridge", "In the wire"],
      right: 0,
      why: "Oxidation is always at the anode, in every kind of cell. Only the sign of the electrode changes.",
    },
  ],
  GENM34: [
    {
      q: "Savings earn 6% a year, compounding monthly. What do you multiply the balance by each month?",
      options: ["1.06", "1.006", "1.005", "1.5"],
      right: 2,
      why: "6% a year is 0.5% a month, and adding 0.5% is the same as multiplying by 1.005.",
    },
    {
      q: "Two variables have a correlation of r = −0.9. What does that tell you?",
      options: [
        "One makes the other go down",
        "As one goes up, the other tends to go down",
        "There's almost no link between them",
        "90% of the points are on the line",
      ],
      right: 1,
      why: "It's a strong negative link. It doesn't tell you that one causes the other.",
    },
    {
      q: "You multiply a 2 × 3 matrix by a 3 × 4 matrix, in that order. What size is the answer?",
      options: ["3 × 3", "4 × 2", "It can't be done", "2 × 4"],
      right: 3,
      why: "The inside numbers match (3 and 3), so it works. The outside numbers give the size: 2 × 4.",
    },
  ],
  METH34: [
    {
      q: "If f(x) = x e^x, what is f′(x)?",
      options: ["e^x", "x e^x", "(x + 1) e^x", "x + e^x"],
      right: 2,
      why: "Product rule: 1 × e^x plus x × e^x, which is (x + 1) e^x.",
    },
    {
      q: "A normal distribution has mean 50 and standard deviation 10. About how much of it is between 40 and 60?",
      options: ["68%", "50%", "95%", "99.7%"],
      right: 0,
      why: "That's one standard deviation each side of the mean, which is about 68%.",
    },
    {
      q: "How many solutions does sin(x) = 1/2 have from 0 to 2π?",
      options: ["One", "Two", "Three", "Four"],
      right: 1,
      why: "Sine is positive in the first and second quadrants, so there's one in each: π/6 and 5π/6.",
    },
  ],
  PHYS34: [
    {
      q: "You throw a ball straight up. What is its acceleration at the very top?",
      options: ["Zero", "9.8 m s^−2 upwards", "9.8 m s^−2 downwards", "It depends how hard you threw it"],
      right: 2,
      why: "Its velocity is zero for an instant, but gravity never stops pulling it down.",
    },
    {
      q: "Light is knocking electrons out of a metal. You make the light brighter but keep the same colour. What changes?",
      options: [
        "Each electron can leave with more energy",
        "More electrons leave each second",
        "The metal's work function goes up",
        "Nothing changes",
      ],
      right: 1,
      why: "Brighter light means more photons each second. Each photon has the same energy, because the colour is the same.",
    },
    {
      q: "An ideal transformer has 100 turns on the primary coil and 500 on the secondary. You put in 12 V AC. What comes out?",
      options: ["60 V", "2.4 V", "12 V", "500 V"],
      right: 0,
      why: "The secondary has five times the turns, so it has five times the voltage: 5 × 12 = 60 V.",
    },
  ],
  PSYC34: [
    {
      q: "Your phone is taken away for a day, and you stop using it in class. What was that?",
      options: ["Positive punishment", "Negative reinforcement", "Positive reinforcement", "Negative punishment"],
      right: 3,
      why: "Something you like was taken away (negative), and the behaviour dropped (punishment).",
    },
    {
      q: "Which part of the brain matters most for forming new explicit memories?",
      options: ["Hippocampus", "Hypothalamus", "Amygdala", "Cerebellum"],
      right: 0,
      why: "The hippocampus encodes explicit memories. The hypothalamus sounds similar but does a different job.",
    },
    {
      q: "Ice cream sales and sunburn go up at the same time. What can you conclude?",
      options: [
        "Ice cream causes sunburn",
        "Sunburn makes people buy ice cream",
        "They're correlated, but that doesn't show cause",
        "Nothing is going on",
      ],
      right: 2,
      why: "Hot days could explain both. A correlation never shows cause by itself.",
    },
  ],
  SPEC34: [
    {
      q: "If z = 3 + 4i, what do you get when you multiply z by its conjugate?",
      options: ["7", "25", "−7", "9 − 16i"],
      right: 1,
      why: "(3 + 4i)(3 − 4i) = 9 + 16 = 25. A complex number times its conjugate is always real.",
    },
    {
      q: "Two vectors, neither of them zero, have a dot product of 0. What does that tell you?",
      options: ["They're parallel", "They're the same length", "They point in opposite directions", "They're at right angles"],
      right: 3,
      why: "The dot product is |a||b| cos(θ). If neither length is zero, then cos(θ) = 0, so the angle is 90°.",
    },
    {
      q: "Which substitution makes the integral of 2x cos(x^2) easy?",
      options: ["u = x^2", "u = 2x", "u = cos(x)", "u = cos(x^2)"],
      right: 0,
      why: "The derivative of x^2 is 2x, which is already there. You're left with the integral of cos(u).",
    },
  ],
};
