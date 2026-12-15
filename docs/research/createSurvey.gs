// Paste into https://script.new and run createSurvey. Keep this script private.
function createSurvey() {
  const props = PropertiesService.getUserProperties();
  const id = props.getProperty('reproproofSurvey');
  let form;
  if (id) {
    form = FormApp.openById(id);
  } else {
    form = FormApp.create('What makes a web bug hard to reproduce?', false);
    props.setProperty('reproproofSurvey', form.getId());
    form.setCollectEmail(false).setLimitOneResponsePerUser(false)
      .setPublishingSummary(false).setShowLinkToRespondAgain(false)
      .setDescription('A 3-minute survey for people who build or test web apps. I’m using the results to decide what to build for ReproProof, my solo Codex Build Challenge project. Participation is voluntary. I may share aggregated results and paraphrased themes publicly. This form does not collect email addresses. Please omit names, company details, private links, code and customer data.')
      .setConfirmationMessage('Thank you! Your feedback will help me choose which debugging problems to tackle first. To volunteer for a short interview, message me on LinkedIn separately.');
    const one = (q, options) => form.addMultipleChoiceItem().setTitle(q).setChoiceValues(options.split('|')).setRequired(true);
    const many = (q, options) => form.addCheckboxItem().setTitle(q).setChoiceValues(options.split('|'));
    const note = q => form.addParagraphTextItem().setTitle(q).setRequired(false);
    one('Which role best describes you?', 'Frontend developer|Backend developer|Full-stack developer|QA or test engineer|Student developer|Other');
    one('How long have you been building or testing software?', 'Under 1 year|1 to under 3 years|3 to under 5 years|5 years or more|Prefer not to say');
    one('In the past month, how many web bugs were difficult for you to reproduce?', 'None|1–2|3–5|6 or more|Unsure');
    one('How long did it take to reproduce your last difficult web bug?', 'Under 10 minutes|10–29 minutes|30–59 minutes|1 to under 3 hours|3 hours or more|Could not reproduce it|Unsure or not applicable');
    many('What was missing from that report? Select all that apply.', 'Exact steps|Expected result|Actual result|Browser or device details|Error messages|Screenshots or video|Starting state or test data|Nothing was missing|Not applicable').showOtherOption(true);
    note('What made that bug difficult to reproduce? A sentence or two is enough.');
    many('Which tools do you use to report or reproduce bugs?', 'GitHub Issues|Jira|Jam|BrowserStack|Playwright|Screenshots or video|None').showOtherOption(true);
    one('In the last three months, have you seen a previously fixed bug return?', 'Yes|No|Unsure or not applicable');
    one('How do you usually create regression tests?', 'Write them manually|Use an AI assistant|Record browser actions|Combine several methods|We do not create them|Other or not applicable');
    note('What would you want a browser recorder to exclude?');
    many('Which features would help you most? Choose up to three or skip if none.', 'Record reproduction steps|Generate a Playwright test|Remove unnecessary steps|Measure how often a bug occurs|Compare results before and after a fix|Mask sensitive data|Export context for a coding assistant')
      .setValidation(FormApp.createCheckboxValidation().requireSelectAtMost(3).build());
    one('Would you consider testing an early prototype?', 'Yes|Maybe|No');
    form.setPublished(true);
  }
  if (form.getItems().length !== 12 || !form.isPublished()) throw Error('Review the incomplete form in Drive before sharing.');
  const link = form.getPublishedUrl();
  console.log(`What’s the longest you’ve spent trying to reproduce a bug someone else reported?

I’m building ReproProof for the Codex Build Challenge. The idea is to turn a browser recording into a short test that reproduces the bug and checks whether the fix works.

If you build or test web apps, even as a student, I’d love to hear about your last debugging experience. I’m especially curious about what was missing from the report.

Take the 3-minute survey here → ${link}

No email required. Please leave out confidential details. If you’re open to a 10-minute interview, send me a DM.

Thanks for helping me decide what to build first!

#WebDevelopment #SoftwareTesting #Codex`);
}
