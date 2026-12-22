import crypto from "node:crypto"
import type { TicketCreate, TicketStatus } from "@repo/models/Ticket"
import { USERS_MOCK } from "@repo/models/mock/AuthUser"
import { calculateDate } from "@repo/utils/date"
import type { JobOutcome } from "@repo/utils/function"
import { handleJob } from "@repo/utils/function"
import { jsonArrayFrom } from "kysely/helpers/postgres"
import { getJsonExpression } from "../../../domain/LogData/insertLogDataUpdate.ts"
import { database } from "../database.ts"

interface TicketAnswerSeed {
  from: "association" | "support"
  body: string
  hoursLater: number
}

interface TicketSeed extends TicketCreate {
  status: TicketStatus
  answers: TicketAnswerSeed[]
}

const TICKETS_SEED: TicketSeed[] = [
  {
    subject: "Le TPE refuse les paiements",
    category: "payment",
    priority: "high",
    status: "inProgress",
    message:
      "Depuis ce matin, le TPE affiche une erreur à chaque paiement par carte.\n\nNous l'avons redémarré deux fois, sans effet. Il y a la queue au local, pouvez-vous regarder rapidement ?",
    answers: [
      {
        from: "support",
        body: "Bonjour, nous voyons les refus de notre côté. Nous regardons avec SumUp.",
        hoursLater: 1,
      },
      {
        from: "association",
        body: "Merci. Nous encaissons en espèces en attendant.",
        hoursLater: 2,
      },
    ],
  },
  {
    subject: "La nouvelle trésorière ne peut pas se connecter",
    category: "access",
    priority: "normal",
    status: "waitingCustomer",
    message:
      "Notre nouvelle trésorière a pris ses fonctions lundi. Elle n'a reçu aucun e-mail pour choisir son mot de passe.",
    answers: [
      {
        from: "support",
        body: "Bonjour, aucun compte n'existe à son nom. Pouvez-vous nous donner son adresse e-mail, son nom et son prénom ?",
        hoursLater: 5,
      },
    ],
  },
  {
    subject: "Écart entre l'export comptable et la caisse",
    category: "accounting",
    priority: "normal",
    status: "resolved",
    message:
      "L'export du mois dernier indique 1 284,50 €, mais notre caisse indique 1 296,50 €. D'où viennent les 12 € d'écart ?",
    answers: [
      {
        from: "support",
        body: "Bonjour, une vente de 12 € a été annulée le dernier jour du mois, après la fermeture de la caisse. L'export en tient compte, pas votre relevé.",
        hoursLater: 20,
      },
      { from: "association", body: "C'est bien ça, merci !", hoursLater: 23 },
    ],
  },
  {
    subject: "Le logo n'apparaît pas sur les reçus",
    category: "bug",
    priority: "low",
    status: "open",
    message:
      "Nous avons changé notre logo la semaine dernière. Il apparaît sur le site, mais les reçus montrent toujours l'ancien.",
    answers: [],
  },
  {
    subject: "Changer le montant de la cotisation en cours d'année",
    category: "other",
    priority: "low",
    status: "resolved",
    message:
      "Notre assemblée générale a voté une cotisation réduite à partir de janvier. Les étudiants déjà cotisants sont-ils concernés ?",
    answers: [
      {
        from: "support",
        body: "Bonjour, non. Le nouveau montant s'applique aux prochaines cotisations, et rien ne change pour les étudiants déjà cotisants.",
        hoursLater: 26,
      },
    ],
  },
  {
    subject: "Un étudiant a été débité deux fois",
    category: "payment",
    priority: "high",
    status: "waitingCustomer",
    message:
      "Un étudiant a rechargé son compte de 20 € hier soir et sa banque montre deux débits. Son solde n'a augmenté que de 20 €.",
    answers: [
      {
        from: "support",
        body: "Bonjour, un seul des deux paiements est confirmé chez nous. L'autre est une autorisation, que la banque annule d'habitude sous quelques jours.\n\nPouvez-vous demander à l'étudiant si le second débit est toujours là ?",
        hoursLater: 3,
      },
    ],
  },
  {
    subject: "Retirer l'accès d'un ancien membre du bureau",
    category: "access",
    priority: "high",
    status: "resolved",
    message:
      "Notre ancien président a encore accès à l'administration. Merci de retirer son accès.",
    answers: [
      {
        from: "support",
        body: "Bonjour, c'est fait, il ne peut plus se connecter.",
        hoursLater: 1,
      },
    ],
  },
  {
    subject: "Date du prochain versement",
    category: "accounting",
    priority: "normal",
    status: "open",
    message:
      "Nous n'avons pas reçu le versement de cette semaine. À quelle date arrive-t-il sur notre compte ?",
    answers: [],
  },
  {
    subject: "La page des ventes reste blanche sur téléphone",
    category: "bug",
    priority: "normal",
    status: "inProgress",
    message:
      "Sur iPhone, la page des ventes reste blanche après la connexion. Tout fonctionne sur ordinateur.",
    answers: [
      {
        from: "support",
        body: "Bonjour, quelle version d'iOS utilisez-vous ?",
        hoursLater: 4,
      },
      { from: "association", body: "iOS 18.1, avec Safari.", hoursLater: 6 },
      {
        from: "support",
        body: "Merci, nous reproduisons le problème et préparons une correction.",
        hoursLater: 28,
      },
    ],
  },
  {
    subject: "Former les nouveaux bénévoles à la caisse",
    category: "other",
    priority: "low",
    status: "open",
    message:
      "Huit bénévoles rejoignent l'équipe du bar. Avez-vous un guide pour leur montrer la caisse ?",
    answers: [],
  },
]

const TICKET_STATUS_AT_OPENING = "open" satisfies TicketStatus

const TICKETS_PER_ASSOCIATION = TICKETS_SEED.length

/** Shares no factor with the number of tickets, so an association opens each of them once. */
const TICKETS_SEED_INDEX_STEP = 3

const TICKETS_FIRST_OPENED_AT = new Date("2026-09-01T07:00:00.000Z")
const TICKETS_HOURS_APART = 22

/** Now and then, a board member opens a ticket through another service without ever using the administration app. */
const TICKETS_PER_AUTHOR_UNKNOWN = 9

const getAt = <Item>(items: readonly Item[], index: number): Item => {
  const item = items[index % items.length]
  if (item == null) {
    throw new Error(`No item at the index "${index}".`)
  }
  return item
}

const getHoursLater = (date: Date, hours: number): Date => {
  return calculateDate({ date: new Date(date), duration: { amount: hours, unit: "hour" } })
}

export const seedTicket = async (): Promise<JobOutcome> => {
  return await handleJob({
    name: "Seed Ticket",
    handler: async () => {
      const associations = await database
        .selectFrom("Association")
        .select((expression) => {
          return [
            "Association.id",
            jsonArrayFrom(
              expression
                .selectFrom("UserAssociation")
                .select("UserAssociation.userId")
                .whereRef("UserAssociation.associationId", "=", "Association.id")
                .orderBy("UserAssociation.userId", "asc"),
            ).as("administrators"),
          ]
        })
        .orderBy("Association.name", "asc")
        .execute()

      const tickets = Array.from({ length: TICKETS_PER_ASSOCIATION }, (_value, ticketIndex) => {
        return associations.map((association, associationIndex) => {
          const index = ticketIndex * associations.length + associationIndex
          const { message, answers, ...ticket } = getAt(
            TICKETS_SEED,
            associationIndex + ticketIndex * TICKETS_SEED_INDEX_STEP,
          )
          const id = crypto.randomUUIDv7()
          const authorUserId =
            index % TICKETS_PER_AUTHOR_UNKNOWN === 0
              ? null
              : getAt(association.administrators, ticketIndex).userId
          const authorId = authorUserId ?? crypto.randomUUIDv7()
          const supportId = getAt(USERS_MOCK, index).id
          const createdAt = getHoursLater(TICKETS_FIRST_OPENED_AT, index * TICKETS_HOURS_APART)
          const lastSupportAnswer = answers.findLast((answer) => {
            return answer.from === "support"
          })
          const logData = { table: "Ticket" as const, entityId: id }
          return {
            ticket: { ...ticket, id, associationId: association.id, authorId, createdAt },
            messages: [
              { ticketId: id, authorId, body: message, sentAt: createdAt },
              ...answers.map((answer) => {
                return {
                  ticketId: id,
                  authorId: answer.from === "support" ? supportId : authorId,
                  body: answer.body,
                  sentAt: getHoursLater(createdAt, answer.hoursLater),
                }
              }),
            ],
            logDataCreate: {
              ...logData,
              action: "create" as const,
              modifiedBy: authorUserId,
              modifiedAt: createdAt,
            },
            logDataStatus:
              lastSupportAnswer == null
                ? []
                : [
                    {
                      ...logData,
                      action: "update" as const,
                      field: "status",
                      oldValue: getJsonExpression(JSON.stringify(TICKET_STATUS_AT_OPENING)),
                      newValue: getJsonExpression(JSON.stringify(ticket.status)),
                      modifiedBy: supportId,
                      modifiedAt: getHoursLater(createdAt, lastSupportAnswer.hoursLater),
                    },
                  ],
          }
        })
      }).flat()
      const messages = tickets.flatMap((ticket) => {
        return ticket.messages
      })

      await database.transaction().execute(async (transaction) => {
        await transaction
          .insertInto("Ticket")
          .values(
            tickets.map(({ ticket }) => {
              return ticket
            }),
          )
          .execute()
        await transaction.insertInto("TicketMessage").values(messages).execute()
        await transaction
          .insertInto("LogData")
          .values(
            tickets.flatMap(({ logDataCreate, logDataStatus }) => {
              return [logDataCreate, ...logDataStatus]
            }),
          )
          .execute()
      })
      return {
        additionalInformation: `${tickets.length} tickets, ${messages.length} messages`,
      }
    },
  })
}
