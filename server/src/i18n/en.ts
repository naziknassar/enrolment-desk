/* Emails are written on the server, so their wording lives here. */
export default {
  reminder: {
    subject: '{institute}: payment reminder for {programme}',
    body: `Hello {firstName},

Our records show that {amount} of your {programme} fee is overdue. It has been due since {date}.

Student number: {studentNo}

If you have already paid, please reply with your receipt number so we can check.

Thank you,
{institute}`,
  },
}
