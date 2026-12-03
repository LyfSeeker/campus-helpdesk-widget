-- ==============================================================================
-- Campus Helpdesk Chatbot - Multi-School Seed Data (SCHOOL_001 Demo)
-- ==============================================================================

USE `gj_school_ai`;

INSERT INTO `schools` (`school_code`, `school_name`, `board`, `location`, `contact_email`, `contact_phone`, `status`)
VALUES (
  'SCHOOL_001',
  'ABC Public School',
  'CBSE Affiliated (Affiliation No. 930012)',
  'Irinjalakuda, Thrissur, Kerala',
  'info@abcpublicschool.edu.in',
  '+91 480 282 5678',
  'active'
)
ON DUPLICATE KEY UPDATE
  `school_name` = VALUES(`school_name`),
  `board` = VALUES(`board`),
  `location` = VALUES(`location`),
  `contact_email` = VALUES(`contact_email`),
  `contact_phone` = VALUES(`contact_phone`),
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
  'ABC Public School',
  '',
  '/assets/abc-school-logo.svg',
  '#1B4BB8',
  'Hi there! Welcome to ABC Public School, Irinjalakuda. How can we help you today? Feel free to ask about admissions, fees, timings, bus routes, or facilities.',
  JSON_ARRAY(
    'Admission Information',
    'Fee Structure',
    'School Timings',
    'School Facilities',
    'Bus Routes & Transport',
    'Contact & Location'
  ),
  'en',
  JSON_ARRAY('en', 'ml'),
  'bottom-right',
  JSON_OBJECT('temperature', 0.3, 'max_output_tokens', 600)
)
ON DUPLICATE KEY UPDATE
  `assistant_name` = VALUES(`assistant_name`),
  `assistant_subtitle` = VALUES(`assistant_subtitle`),
  `logo_url` = VALUES(`logo_url`),
  `primary_color` = VALUES(`primary_color`),
  `welcome_message` = VALUES(`welcome_message`),
  `suggested_questions` = VALUES(`suggested_questions`);

INSERT INTO `school_faqs` (`school_id`, `category`, `question`, `answer`, `language`) VALUES
(
  @school_id,
  'Admissions',
  'What is the admission procedure?',
  'Admissions for Nursery to Class IX and Class XI open in January each year. Parents can apply at our Irinjalakuda campus office between 8:30 AM and 4:00 PM (Monday to Saturday). Required documents include the birth certificate, Transfer Certificate (for Class II and above), previous report card, and passport-size photographs.',
  'en'
),
(
  @school_id,
  'Fees',
  'What is the fee structure?',
  'Annual tuition and term fees vary by grade level: Kindergarten (₹28,000/year), Primary Classes I-V (₹34,000/year), Middle School Classes VI-VIII (₹38,000/year), and High School Classes IX-XII (₹44,000/year). Fees can be paid in three term instalments (June, October, and January). Optional bus transport fees depend on distance slab.',
  'en'
),
(
  @school_id,
  'Timings',
  'What are the school timings?',
  'Regular classes I to XII run from 8:45 AM to 3:15 PM (Monday to Friday). Kindergarten (LKG & UKG) operates from 9:00 AM to 12:45 PM. The administrative office is open Monday to Saturday from 8:30 AM to 4:00 PM.',
  'en'
),
(
  @school_id,
  'Facilities',
  'What facilities and transport routes does the school provide?',
  'ABC Public School offers interactive smart classrooms, Physics, Chemistry, and Biology laboratories, two Computer & Robotics labs, a 12,000+ book library, football ground, basketball court, indoor auditorium, medical infirmary, and 14 GPS-enabled school buses covering Irinjalakuda, Chalakudy, Kodungallur, Mala, and Thrissur.',
  'en'
),
(
  @school_id,
  'Contact',
  'How can I contact the school or principal?',
  'You can reach ABC Public School at +91 480 282 5678 or email info@abcpublicschool.edu.in. Address: Koodalmanikyam Road, Irinjalakuda, Thrissur, Kerala 680121. Principal meeting hours are 10:00 AM to 12:00 PM on weekdays by prior appointment.',
  'en'
);

-- ==============================================================================
-- Template: Onboarding Another Existing School Website (e.g. SCHOOL_002)
-- ==============================================================================
-- INSERT INTO `schools` (`school_code`, `school_name`, `board`, `location`, `contact_email`, `contact_phone`, `status`)
-- VALUES ('SCHOOL_002', 'St. Marys Higher Secondary School', 'Kerala State / CBSE', 'Thrissur, Kerala', 'office@stmarys.edu.in', '+91 487 232 1000', 'active');
--
-- SET @s2 = LAST_INSERT_ID();
-- INSERT INTO `school_domains` (`school_id`, `domain`, `verified`, `status`) VALUES (@s2, 'stmarys.edu.in', 1, 'active');
-- INSERT INTO `school_ai_settings` (`school_id`, `assistant_name`, `assistant_subtitle`, `logo_url`, `primary_color`, `welcome_message`)
-- VALUES (@s2, 'St. Marys Helpdesk', '', 'https://stmarys.edu.in/logo.png', '#0F766E', 'Welcome to St. Marys School! How can we assist you?');
-- INSERT INTO `school_faqs` (`school_id`, `category`, `question`, `answer`)
-- VALUES (@s2, 'Admissions', 'When do admissions open?', 'Admissions open in March. Contact our office for application details.');
