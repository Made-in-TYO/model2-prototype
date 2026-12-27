/*
  Английские тексты игры модели 2. Устройство точно такое же, как в content.js: те же ключи в том же порядке, только без пометок src и note.
  Этот файл собран из perevod/slovar_en.js командой node perevod/sobrat.js en, править нужно словарь. Меняется русский текст - меняется и этот,
  тест tests/check_lang.js сверяет устройство, вставки, пункты анкеты и то, что файл собран из словаря.
  Анкета: PVR, TR, PR и PIC - пункты утвержденной таблицы Items модели 2 (колонка Adapted item), переделанные по правилам PDF 27.11: вместо
  my university, my program, my courses, my instructors стоят University A, this program, ее курсы и преподаватели; то, что будет во время
  учебы (PVR2-PVR4, PR), - в будущем времени; в PVR2 students вместо us. TA - те же шесть оригиналов Schnackenberg et al. (2021), что и TR,
  вместо [X] информация о критериях. INT - Spears & Singh (2004), вместо покупки запись на программу.
  Надписи демо в игре всегда русские: их видят только исследователи.
*/
window.M2_LANGS = window.M2_LANGS || {};
window.M2_LANGS.en = {
  "start": {
    "kicker": { "text": "CHOOSING A PROGRAM" },
    "title": { "text": "Choose where to study" },
    "story": { "text": "You run a small company and have already decided to continue your education. The program “Data-Driven Management Decisions” is offered at three universities. Visit each one, see how the program works there, and choose where to study." },
    "terms": { "text": "Participation is voluntary and anonymous and does not affect your grades. It takes 15-20 minutes." },
    "termsMore": { "text": "We do not ask for your name or contact details. You can leave at any time by simply closing the page." },
    "ageLabel": { "text": "How old are you?" },
    "consentLabel": { "text": "I am 18 or older, I have read the terms of participation, and I agree to take part" },
    "needConsent": { "text": "Select the consent box to start." },
    "button": { "text": "Start" },
    "under18Title": { "text": "Thank you for your interest!" },
    "under18Text": { "text": "Only people aged 18 and over can take part in this study. Your answers have not been saved." }
  },
  "avatar": {
    "title": { "text": "Choose a character" },
    "lead": { "text": "This is you on the campus map." },
    "next": { "text": "Next" }
  },
  "concepts": {
    "title": { "text": "Before you start: six concepts" },
    "lead": { "text": "Take about two minutes to read them. You will see them again in the questions at the end." },
    "exampleLabel": { "text": "Example" },
    "sourceLabel": { "text": "Source" },
    "next": { "text": "Next" },
    "back": { "text": "Back" },
    "go": { "text": "Go to the map" },
    "items": [
      {
        "code": "PVR",
        "name": "Verification protocols",
        "def": "The rules and steps for checking answers from generative AI in a study program: what to check, what to check it against, and how. It is recommended to verify information from AI against reliable external sources.",
        "example": "At a pharmacy, the rules require two employees to check every prescription that was read by AI.",
        "source": "Kasneci et al., 2023"
      },
      {
        "code": "TR",
        "name": "Transparency of AI use",
        "def": "How complete, clear, and accurate you find the information that an organization itself shares about its use of AI in teaching and learning.",
        "example": "A driving school's website says plainly which lessons use an AI simulator and what it does.",
        "source": "Schnackenberg & Tomlinson, 2016"
      },
      {
        "code": "TA",
        "name": "Transparency of assessment and selection criteria",
        "def": "How complete, clear, and accurate you find the information about who assesses work, by which criteria, and how the best work is selected. To make this possible, the criteria and expectations are described explicitly and in advance.",
        "example": "A cooking contest's website shows right away who judges the dishes and what lowers the score.",
        "source": "Schnackenberg & Tomlinson, 2016; Jönsson & Prins, 2019"
      },
      {
        "code": "PR",
        "name": "Perceived academic rigor",
        "def": "How much a program requires students to work actively with meaningful content, think at a high level (analyze, compare, build arguments), and meet high but achievable expectations.",
        "example": "In a course, you do not just summarize a topic: you have to find the weak points in someone else's argument and defend your own solution.",
        "source": "Draeger et al., 2013"
      },
      {
        "code": "PIC",
        "name": "Institutional competence",
        "def": "Whether, in your opinion, an organization has the skills, abilities, and qualities to do its job well in a particular area. Here, that area is teaching and learning with AI.",
        "example": "You trust a repair shop with a difficult phone repair because you know it can do the job.",
        "source": "Mayer, Davis & Schoorman, 1995"
      },
      {
        "code": "INT",
        "name": "Intention to choose the program",
        "def": "A conscious plan to make an effort to enroll in the program.",
        "example": "You do not just think a course is good: you have already decided to enroll in it in the spring.",
        "source": "Spears & Singh, 2004"
      }
    ]
  },
  "map": {
    "title": { "text": "Campus" },
    "lead": { "text": "Tap or click a building to go in. Visit all three, in any order." },
    "visited": { "text": "Visited" },
    "allDone": { "text": "You have visited all three universities." },
    "toChoice": { "text": "Make your choice" }
  },
  "uni": {
    "kicker": { "text": "UNIVERSITY {U}" },
    "lead": { "text": "Tap or click each stand and read the card. Then there will be three short questions." },
    "ok": { "text": "Got it" },
    "opened": { "text": "Cards opened: {n} of 4" },
    "needOpen": { "text": "Open all four cards." },
    "toCheck": { "text": "Go to the questions" }
  },
  "cards": {
    "program": {
      "title": { "text": "Program" },
      "name": { "text": "Data-Driven Management Decisions" },
      "facts": {
        "text": [
          "6 months",
          "online",
          "6 class hours per week",
          "Tuesday and Thursday evenings"
        ]
      },
      "priceFact": { "text": "60,000 rubles" },
      "aboutTitle": { "text": "About the program" },
      "about": { "text": "Teaches you to analyze company data and make management decisions based on it." },
      "defenseTitle": { "text": "Final project and presentation" },
      "defense": { "text": "Final project: based on your company's data. Online presentation: up to 10 minutes, followed by questions." }
    },
    "tr": {
      "title": { "text": "Use of AI in the program" },
      "high": [
        {
          "h": { "text": "Where AI is used" },
          "list": {
            "text": [
              "An AI agent answers students' questions about the class materials",
              "A separate module teaches how to use AI in business"
            ]
          },
          "p": { "text": "In assignments, AI may be used for ideas and drafts." }
        },
        {
          "h": { "text": "Rules for working with AI" },
          "p": { "text": "The use of AI must be disclosed." }
        }
      ],
      "low": [
        {
          "h": { "text": "Where AI is used" },
          "p": { "text": "AI is used in some parts of the program." }
        },
        {
          "h": { "text": "Rules for working with AI" },
          "p": { "text": "The rules depend on the assignment and are announced during the program." }
        }
      ]
    },
    "pvr": {
      "title": { "text": "Rules for verifying AI answers" },
      "high": {
        "lead": { "text": "If you use AI in an assignment, you must check its answer in three steps before submitting your work:" },
        "steps": [
          { "text": "Check the key claims against the assignment data." },
          { "text": "Check whether the answer is logically consistent." },
          { "text": "Note what needs correction or further justification." }
        ],
        "after": { "text": "These steps are covered in the first class." },
        "violation": { "text": "If a violation of the rules for working with AI is suspected, the work will be discussed at a meeting. If the violation is confirmed, the work must be redone." }
      },
      "low": {
        "lead": { "text": "There are no formal rules for verifying AI answers. Students decide for themselves how to check them." }
      }
    },
    "ta": {
      "title": { "text": "Assessment of work" },
      "high": [
        {
          "h": { "text": "Who assesses the work" },
          "p": { "text": "The final project is assessed by a program instructor using published criteria." }
        },
        {
          "h": { "text": "Criteria for the final project" },
          "list": {
            "text": [
              "The problem is fully solved: up to 10 points",
              "The conclusions are supported by data: up to 10 points",
              "The solution is clearly presented: up to 10 points"
            ]
          },
          "p": { "text": "The criteria are published before the program starts." }
        },
        {
          "h": { "text": "Points and comments" },
          "p": { "text": "You receive points and comments for each criterion one week after submission." }
        },
        {
          "h": { "text": "Best work" },
          "p": { "text": "The three projects with the highest total scores are discussed in the final class." }
        }
      ],
      "low": [
        {
          "h": { "text": "Who assesses the work" },
          "p": { "text": "The final project is assessed by program instructors." }
        },
        {
          "h": { "text": "Criteria for the final project" },
          "p": { "text": "There are no criteria for assessing work. Instructors assess work based on their own experience." }
        },
        {
          "h": { "text": "Points and comments" },
          "p": { "text": "The final grade for the project is announced after it has been assessed." }
        },
        {
          "h": { "text": "Best work" },
          "p": { "text": "The best projects may be discussed in one of the classes." }
        }
      ]
    },
    "noInfo": { "text": "University C does not provide this information." }
  },
  "check": {
    "title": { "text": "Three questions about University {U}" },
    "lead": { "text": "Answer from memory. You cannot go back to the cards." },
    "submit": { "text": "Submit" },
    "needAll": { "text": "Answer all three questions." },
    "right": { "text": "Correct" },
    "wrongPrefix": { "text": "The card said:" },
    "toMap": { "text": "Go to the map" },
    "toChoiceLast": { "text": "Next" },
    "questions": [
      {
        "id": "TR",
        "q": "What does University {U} say about the rules for working with AI?",
        "options": {
          "high": "AI may be used for ideas and drafts, and its use must be disclosed",
          "low": "The rules depend on the assignment and are announced during the program",
          "wrong": "Using AI in the program is prohibited",
          "none": "University C does not provide this information"
        }
      },
      {
        "id": "PVR",
        "q": "How does University {U} suggest checking AI answers?",
        "options": {
          "high": "In three steps that are covered in the first class",
          "low": "Students decide for themselves how to check",
          "wrong": "An instructor checks AI answers instead of the student",
          "none": "University C does not provide this information"
        }
      },
      {
        "id": "TA",
        "q": "What does University {U} say about the criteria for assessing the final project?",
        "options": {
          "high": "Three criteria, up to 10 points each, published before the program starts",
          "low": "There are no criteria, and instructors assess work based on their own experience",
          "wrong": "The criteria are announced during the program",
          "none": "University C does not provide this information"
        }
      }
    ]
  },
  "choice": {
    "kicker": { "text": "ALL THREE UNIVERSITIES VISITED" },
    "title": { "text": "Where will you study?" },
    "button": { "text": "Choose" },
    "note": { "text": "The next questions are about the program you choose." },
    "needChoice": { "text": "Choose a university." }
  },
  "survey": {
    "instruction": { "text": "You chose the program at University {U}. Answer the questions about it. Indicate how much you agree with each statement." },
    "scale": {
      "text": [
        "Strongly disagree",
        "Disagree",
        "Somewhat disagree",
        "Neither agree nor disagree",
        "Somewhat agree",
        "Agree",
        "Strongly agree"
      ]
    },
    "page": { "text": "Part {n} of 6" },
    "remind": { "text": "Remind me what the cards said" },
    "remindClose": { "text": "Hide the cards" },
    "next": { "text": "Next" },
    "back": { "text": "Back" },
    "needAll": { "text": "Respond to all the statements on this screen." }
  },
  "intent": {
    "instruction": { "text": "Imagine that these programs really exist and that you are now choosing a program for yourself. Rate your intention to enroll in the program at University {U} as it was described in the game." },
    "remind": { "text": "Remind me what the cards said" },
    "remindClose": { "text": "Hide the cards" },
    "next": { "text": "Finish" },
    "back": { "text": "Back" },
    "needAll": { "text": "Mark your answer on all five scales." }
  },
  "final": {
    "kicker": { "text": "GAME COMPLETE" },
    "title": { "text": "Thank you for playing!" },
    "aboutTitle": { "text": "What we studied" },
    "about": { "text": "We studied whether clear information about working with AI and about assessment criteria, together with support for checking AI answers, is related to how rigorous a program seems, how competent a university seems, and which program people choose." },
    "saved": { "text": "Your answers have been saved. You can close this page." },
    "savePending": { "text": "Saving your answers. Please do not close this page." },
    "saveError": { "text": "Your answers could not be saved. Check your internet connection and press the button again." },
    "retry": { "text": "Send again" },
    "prototype": { "text": "This is a prototype: answers are not sent anywhere." },
    "again": { "text": "Play again" },
    "already": { "text": "You have already completed the game on this device. Thank you!" }
  },
  "sound": {
    "on": { "text": "Turn off music and sounds" },
    "off": { "text": "Turn on music and sounds" }
  },
  "items": [
    {
      "code": "PVR",
      "type": "agree",
      "items": [
        { "code": "PVR1", "text": "The courses in this program expect verification of generative AI outputs using credible sources." },
        { "code": "PVR2", "text": "Instructors in this program will guide students in how to verify answers provided by AI." },
        { "code": "PVR3", "text": "Instructors in this program will provide guidance on how to evaluate or interpret AI-generated content." },
        { "code": "PVR4", "text": "Instructors in this program will set clear expectations for revising or improving work after using generative AI." },
        { "code": "PVR5", "text": "I am clear on University A's guidelines for generative AI and academic integrity." },
        { "code": "PVR6", "text": "I am clear on how instructors in this program will respond to suspected inappropriate use of generative AI in the classroom." }
      ]
    },
    {
      "code": "TR",
      "type": "agree",
      "items": [
        { "code": "TR1", "text": "I have all the information I need from University A about the use of AI in teaching and learning." },
        { "code": "TR2", "text": "A sufficient amount of information about the use of AI in teaching and learning is presented by University A." },
        { "code": "TR3", "text": "The information presented by University A about the use of AI in teaching and learning is understandable." },
        { "code": "TR4", "text": "The information from University A about the use of AI in teaching and learning is clear." },
        { "code": "TR5", "text": "The information from University A about the use of AI in teaching and learning appears to be true." },
        { "code": "TR6", "text": "The information from University A about the use of AI in teaching and learning appears correct." }
      ]
    },
    {
      "code": "TA",
      "type": "agree",
      "items": [
        { "code": "TA1", "text": "I have all the information I need from University A about the program's criteria for assessing work and selecting the best work." },
        { "code": "TA2", "text": "A sufficient amount of information about the program's criteria for assessing work and selecting the best work is presented by University A." },
        { "code": "TA3", "text": "The information presented by University A about the program's criteria for assessing work and selecting the best work is understandable." },
        { "code": "TA4", "text": "The information from University A about the program's criteria for assessing work and selecting the best work is clear." },
        { "code": "TA5", "text": "The information from University A about the program's criteria for assessing work and selecting the best work appears to be true." },
        { "code": "TA6", "text": "The information from University A about the program's criteria for assessing work and selecting the best work appears correct." }
      ]
    },
    {
      "code": "PR",
      "type": "agree",
      "items": [
        { "code": "PR1", "text": "Instructors in this program will ask students to point out any fallacies in basic ideas, principles, or points of view presented in courses." },
        { "code": "PR2", "text": "Instructors in this program will ask students to argue for or against a particular point of view." },
        { "code": "PR3", "text": "Exams or assignments in this program will require students to compare or contrast topics or ideas from a course." },
        { "code": "PR4", "text": "Exams or assignments in this program will require students to point out the strengths and weaknesses of a particular argument or point of view." },
        { "code": "PR5", "text": "Exams or assignments in this program will require students to argue for or against a particular point of view and defend their argument." }
      ]
    },
    {
      "code": "PIC",
      "type": "agree",
      "items": [
        { "code": "PIC1", "text": "University A is very capable of performing its job in teaching and learning with AI." },
        { "code": "PIC2", "text": "University A is known to be successful at the things it tries to do in teaching and learning with AI." },
        { "code": "PIC3", "text": "University A has much knowledge about the work that needs to be done in teaching and learning with AI." },
        { "code": "PIC4", "text": "I feel very confident about University A's skills in teaching and learning with AI." },
        { "code": "PIC5", "text": "University A has specialized capabilities in teaching and learning with AI that can improve students' learning outcomes." },
        { "code": "PIC6", "text": "University A is well qualified in teaching and learning with AI." }
      ]
    },
    {
      "code": "INT",
      "type": "bipolar",
      "items": [
        { "code": "INT1", "left": "Never", "right": "Definitely" },
        { "code": "INT2", "left": "Definitely do not intend to enroll", "right": "Definitely intend to enroll" },
        { "code": "INT3", "left": "Very low interest in enrolling in this program", "right": "Very high interest in enrolling in this program" },
        { "code": "INT4", "left": "Definitely will not enroll", "right": "Definitely will enroll" },
        { "code": "INT5", "left": "Probably will not enroll", "right": "Probably will enroll" }
      ]
    }
  ],
  "extra": {
    "ageOptions": {
      "options": [
        { "value": "under18", "label": "Under 18" },
        { "value": "18-20", "label": "18-20" },
        { "value": "21-23", "label": "21-23" },
        { "value": "24-26", "label": "24-26" },
        { "value": "27-30", "label": "27-30" },
        { "value": "31-40", "label": "31-40" },
        { "value": "41+", "label": "41 or older" }
      ]
    },
    "progress": {
      "text": [
        "Concepts",
        "Universities {n}/3",
        "Choice",
        "Questions",
        "Finish"
      ]
    },
    "appTitle": { "text": "Choosing a program" },
    "mapCounter": { "text": "Universities {n}/3" },
    "needAge": { "text": "Choose your age." },
    "loading": { "text": "Loading..." },
    "uniName": { "text": "University {U}" },
    "loadError": { "text": "The game did not load completely. Check your internet connection and refresh the page." },
    "loadRetry": { "text": "Refresh the page" },
    "noscript": { "text": "To play, turn on JavaScript in your browser." },
    "avatarLabel": { "text": "Character {n} of 6" },
    "langName": { "text": "English" },
    "langTitle": { "text": "Choose your language" },
    "langChange": { "text": "Language" }
  }
};
