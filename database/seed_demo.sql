-- ==============================================================================
-- GJ School AI Assistant - Demo Seed Data (ABC Public School)
-- ==============================================================================

USE `gj_school_ai`;

INSERT INTO `schools` (`school_code`, `school_name`, `board`, `location`, `contact_email`, `contact_phone`, `status`)
VALUES (
  'SCHOOL_001',
  'ABC Public School',
  'CBSE',
  'Irinjalakuda, Thrissur, Kerala',
  'info@abcpublicschool.edu.in',
  '+91 480 282 5678',
  'active'
)
ON DUPLICATE KEY UPDATE
  `school_name` = VALUES(`school_name`),
  `status` = 'active';

SET @school_id = (SELECT `id` FROM `schools` WHERE `school_code` = 'SCHOOL_001' LIMIT 1);

INSERT IGNORE INTO `school_domains` (`school_id`, `domain`, `verified`, `status`) VALUES
(@school_id, 'localhost', 1, 'active'),
(@school_id, '127.0.0.1', 1, 'active'),
(@school_id, 'abcpublicschool.edu.in', 1, 'active');

INSERT INTO `school_ai_settings` (
  `school_id`,
  `assistant_name`,
  `assistant_subtitle`,
  `logo_url`,
  `primary_color`,
  `welcome_message`,
  `suggested_questions`,
  `default_language`,
  `supported_languages`,
  `widget_position`,
  `model_configuration`
)
VALUES (
  @school_id,
  'ABC Campus Concierge',
  'Irinjalakuda • Virtual Assistant',
  '/assets/abc-school-logo.svg',
  '#2563EB',
  'Hello! Welcome to ABC Public School. Ask me anything about admissions, fee structure, school timings, facilities, transportation, or academic calendar.',
  JSON_ARRAY(
    'Admission Information',
    'Fee Structure',
    'School Timings',
    'School Facilities',
    'Contact Information',
    'Academic Calendar'
  ),
  'en',
  JSON_ARRAY('en', 'ml'),
  'bottom-right',
  JSON_OBJECT('temperature', 0.3, 'max_output_tokens', 600)
)
ON DUPLICATE KEY UPDATE
  `assistant_name` = VALUES(`assistant_name`),
  `primary_color` = VALUES(`primary_color`),
  `welcome_message` = VALUES(`welcome_message`),
  `suggested_questions` = VALUES(`suggested_questions`);

INSERT INTO `school_faqs` (`school_id`, `category`, `question`, `answer`, `language`) VALUES
(
  @school_id,
  'Admissions',
  'What is the admission procedure?',
  'Admissions for Nursery to Class IX and Class XI open in January each year. Parents can submit the online enquiry form on our Admissions page or collect the prospectus from the school office between 9:00 AM and 3:30 PM (Monday to Friday). Required documents include the birth certificate, previous school Transfer Certificate (for Class II and above), last academic report card, and 3 passport-size photographs.',
  'en'
),
(
  @school_id,
  'Fees',
  'What is the fee structure?',
  'Annual tuition and term fees vary by grade level: Kindergarten (₹28,000/year), Primary Classes I–V (₹34,000/year), Middle School Classes VI–VIII (₹38,000/year), and High School Classes IX–XII (₹44,000/year). Fees can be paid in three term instalments (June, October, and January). Optional bus transport fees depend on distance slab.',
  'en'
),
(
  @school_id,
  'Timings',
  'What are the school timings?',
  'Regular school hours are 8:45 AM to 3:15 PM, Monday through Friday. Kindergarten (LKG & UKG) operates from 9:00 AM to 12:45 PM. The administrative office is open Monday to Saturday from 8:30 AM to 4:00 PM (second Saturdays closed).',
  'en'
),
(
  @school_id,
  'Facilities',
  'What facilities does the school provide?',
  'ABC Public School offers smart interactive classrooms, NABL-aligned Physics, Chemistry, and Biology laboratories, two Computer & Robotics labs, a 12,000-book library, a full-size football ground, basketball court, indoor auditorium, CCTV-monitored campus, medical infirmary with a trained nurse, and GPS-enabled school buses across Kochi.',
  'en'
),
(
  @school_id,
  'Contact',
  'How can I contact the school or principal?',
  'You can reach the ABC Public School office at +91 484 242 5678 or email info@abcpublicschool.edu.in. Campus address: Civil Line Road, Kakkanad, Kochi, Kerala 682030. Principal meeting hours are 10:00 AM to 12:00 PM on weekdays by prior appointment.',
  'en'
),
(
  @school_id,
  'Calendar',
  'When does the academic year start and where is the academic calendar?',
  'The new academic year begins on June 1st (or the first working Monday of June) and runs through March, divided into Term I (June–October) and Term II (November–March). Annual Onam, Christmas, and Summer vacations follow the Kerala CBSE school calendar.',
  'en'
);
