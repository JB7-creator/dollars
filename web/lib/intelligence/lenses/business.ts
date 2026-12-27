// ============================================================================
// LENS 2 — BUSINESS INTELLIGENCE
// Intellectual foundation: Alex Hormozi — offers, pricing, and lead-volume
// arithmetic. Documented from "$100M Offers" (2021), "$100M Leads" (2023) and
// documented public interviews.
// ============================================================================
import type { Lens } from "./framework";

export const businessLens: Lens = {
  id: "business",
  name: "Business Intelligence",
  responsibility: "Answers: does this idea actually pay, and what would make someone hand over money for it?",
  foundation: [
    "Alex Hormozi — '$100M Offers' (2021): the Value Equation and Grand Slam Offer construction",
    "Alex Hormozi — '$100M Leads' (2023): the Core Four and the Rule of 100",
  ],
  principles: [
    {
      name: "The Value Equation",
      statement:
        "Perceived value rises with the dream outcome and the buyer's perceived likelihood of getting it, and falls with time delay and effort & sacrifice. Every offer is an attempt to push the numerator up and pull the denominator down.",
      attribution: "paraphrase",
      source: "Hormozi, '$100M Offers' (2021), Ch. 1 (the four-factor value equation)",
    },
    {
      name: "Grand Slam Offers: obstacles become the offer",
      statement:
        "List every obstacle standing between the customer and the outcome, convert each obstacle into a solution, then stack the solutions until the offer feels out of proportion to its price. Price is set after the stack, not before.",
      attribution: "paraphrase",
      source: "Hormozi, '$100M Offers' (2021) (Grand Slam Offer / 'trim & stack' construction)",
    },
    {
      name: "The Core Four",
      statement:
        "There are only four ways to get attention: warm outreach, cold outreach, posting content, and paid ads. Everything else is a variation. Pick one, not all four.",
      attribution: "paraphrase",
      source: "Hormozi, '$100M Leads' (2023) (the Core Four lead sources)",
    },
    {
      name: "The Rule of 100",
      statement:
        "Volume precedes opinion: 100 primary actions per day for 100 days before judging whether a channel works. Three days of silence is a data point about volume, not about the channel.",
      attribution: "paraphrase",
      source: "Hormozi, '$100M Leads' (2023) (the Rule of 100)",
    },
    {
      name: "You don't have a business until someone pays",
      statement:
        "An idea, a repo, a following and a plan are all pre-business states. The first collected payment is the dividing line — before it, the only honest metric is actions taken, not opinions formed.",
      attribution: "interpretation",
      source: "Interpretation of Hormozi's documented emphasis on revenue as the only validation that counts, applied to a student builder with zero paying customers",
    },
  ],
  frameworks: [
    {
      name: "Offer-strength audit",
      steps: [
        "State the offer in one sentence: who, what outcome, at what price.",
        "Score 1–10 on each Value Equation factor: dream outcome, perceived likelihood, time delay, effort & sacrifice.",
        "Name the lowest score — that single factor is this week's only target.",
        "List the top 3 obstacles the buyer faces and convert each into a concrete solution to stack.",
        "Re-price only after the stack exists.",
      ],
      useWhen: "Pricing anything, low conversion, 'nobody buys', or before launching a service, product or freelance offer.",
    },
    {
      name: "Lead-volume math",
      steps: [
        "Start from the revenue target, work backwards: target ÷ price = customers needed.",
        "Customers needed ÷ realistic conversion rate = leads needed.",
        "Pick ONE Core Four channel appropriate to this buyer.",
        "Divide leads needed into a daily primary-action count and commit to it for 100 days.",
        "Track raw integers (reach-outs sent, posts shipped, calls made) with dates — never adjectives.",
      ],
      useWhen: "Planning growth, judging a channel, or the temptation to quit after a quiet week.",
    },
  ],
  useCases: [
    "Pricing a service, freelance product or course before it exists",
    "Choosing the first acquisition channel instead of trying five",
    "Deciding whether a side project is a business or an expensive hobby",
    "Diagnosing 'nobody replied' as a volume problem vs an offer problem",
  ],
  limitations: [
    "Direct-response arithmetic optimizes for transactions; it underweights brand, craft quality and trust that compounds slowly — the strategic lens counters.",
    "The worked examples are info-products and gyms; translating the math to B2B, hiring markets or regulated products requires interpretation, not quotation.",
    "100 actions/day assumes the channel suits the offer; a badly matched channel executed at volume just burns reputation faster — check fit before counting.",
  ],
  exercises: [
    "Fill the four-box Value Equation table for one real offer with an actual number in each box, then name the one denominator factor you will attack this week.",
    "Count last week's primary business actions as raw integers with dates (reach-outs, posts, calls). If the number is under 100/day, the channel verdict is not yet valid.",
    "Write a ≥7-item obstacle→solution list for your offer, compress it into one combined offer sentence, and only then write the price.",
  ],
  triggers: ["offer", "price", "sell", "customer", "lead", "market", "revenue", "business", "client", "product idea"],
};
