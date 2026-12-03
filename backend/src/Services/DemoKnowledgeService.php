<?php

declare(strict_types=1);

namespace GjSchoolAi\Services;

use GjSchoolAi\Config\Env;

/**
 * School configuration and structured knowledge source for ABC Public School (SCHOOL_001).
 * Location: Irinjalakuda, Thrissur, Kerala.
 */
final class DemoKnowledgeService
{
    public function getSchoolConfig(string $schoolCode): ?array
    {
        if (strtoupper($schoolCode) !== 'SCHOOL_001') {
            return null;
        }

        return [
            'school_code' => 'SCHOOL_001',
            'school_name' => 'ABC Public School',
            'board' => 'CBSE Affiliated (Affiliation No. 930012)',
            'location' => 'Irinjalakuda, Thrissur, Kerala',
            'contact_phone' => '+91 480 282 5678',
            'contact_email' => 'info@abcpublicschool.edu.in',
            'office_hours' => 'Mon–Sat, 8:30 AM – 4:00 PM',
            'assistant_name' => 'ABC Public School',
            'assistant_subtitle' => '',
            'logo_url' => rtrim((string) Env::get('APP_URL', 'http://127.0.0.1:8000'), '/') . '/assets/abc-school-logo.svg',
            'primary_color' => '#1B4BB8',
            'widget_position' => 'bottom-right',
            'default_language' => 'en',
            'supported_languages' => ['en', 'ml'],
            'welcome_message' => 'Hi there! Welcome to ABC Public School, Irinjalakuda. How can we help you today? Feel free to ask about admissions, fees, timings, bus routes, or facilities.',
            'suggested_questions' => [
                'Admission Information',
                'Fee Structure',
                'School Timings',
                'School Facilities',
                'Bus Routes & Transport',
                'Contact & Location',
            ],
        ];
    }

    /**
     * Structured school knowledge sections used to ground Gemini/OpenAI answers.
     *
     * @return array<int, array{source: string, content: string}>
     */
    public function getKnowledgeSections(string $schoolCode): array
    {
        if (strtoupper($schoolCode) !== 'SCHOOL_001') {
            return [];
        }

        return [
            [
                'source' => 'School Profile',
                'content' => 'ABC Public School, established in 2004, is a co-educational CBSE-affiliated institution (Affiliation No. 930012) located on Koodalmanikyam Temple Road, Irinjalakuda, Thrissur District, Kerala 680121. It offers classes from Kindergarten (LKG & UKG) to Class XII (Science, Commerce, and Humanities streams in Senior Secondary). This virtual campus desk is available 24/7 online to answer school queries anytime.',
            ],
            [
                'source' => 'Admission Guidelines 2026–27',
                'content' => 'Admissions for Nursery/LKG to Class IX and Class XI open every January. Parents can submit the online Admission Enquiry form on the school website or collect the prospectus from the Irinjalakuda campus office between 9:00 AM and 3:30 PM (Monday to Friday). Minimum age for LKG is 3.5+ years as of June 1. Shortlisted candidates attend an informal interaction/baseline assessment with parents. Required documents for admission: (1) Birth Certificate (original for verification + photocopy), (2) Previous school Transfer Certificate (TC) for Class II and above, (3) Previous academic year Report Card / Progress Report, (4) 3 recent passport-size photographs of the student, (5) Aadhaar copy of student and parents (optional for KYC).',
            ],
            [
                'source' => 'Fee Structure Circular 2026–27',
                'content' => 'Annual Tuition & Term Fees at ABC Public School, Irinjalakuda: Kindergarten (LKG & UKG): ₹28,000/year; Primary (Classes I–V): ₹34,000/year; Middle School (Classes VI–VIII): ₹38,000/year; High & Senior Secondary (Classes IX–XII): ₹44,000/year. One-time Admission Registration fee for new students: ₹5,000. Fees can be paid in 3 term instalments (June, October, January) via online portal or school accounts counter. Optional school bus transport fee ranges from ₹1,200 to ₹2,400 per month depending on distance from Irinjalakuda.',
            ],
            [
                'source' => 'School Handbook',
                'content' => 'Regular school timings for Classes I to XII are 8:45 AM to 3:15 PM (Monday to Friday). Kindergarten (LKG & UKG) timings are 9:00 AM to 12:45 PM. School administrative office hours are 8:30 AM to 4:00 PM Monday to Saturday (closed on second Saturdays and public holidays).',
            ],
            [
                'source' => 'School Prospectus',
                'content' => 'Campus Facilities in Irinjalakuda: Smart interactive classrooms with digital boards, NABL-aligned Physics, Chemistry, and Biology laboratories, two Computer & Robotics innovation labs, a 12,000-volume library & reading hall, full-size football ground, basketball court, indoor multipurpose auditorium, 24/7 CCTV surveillance, filtered drinking water stations, and a medical infirmary staffed by a trained full-time nurse.',
            ],
            [
                'source' => 'Transport & Bus Route Policy',
                'content' => 'ABC Public School operates 14 GPS-enabled school buses with speed governors and trained attendants. Routes cover Irinjalakuda Town, Kallettumkara, Chalakudy, Kodungallur, Mala, Pudukkad, Ollur, Triprayar, Mapranam, and Thrissur Town.',
            ],
            [
                'source' => 'Academic Calendar 2026–27',
                'content' => 'The academic year starts on the first working Monday of June (June 1) and concludes in March. Divided into Term I (June–October) and Term II (November–March). Major holidays include Onam Vacation (10 days in Aug/Sep), Thrissur Pooram / local festival holidays as notified, Christmas Vacation (Dec 23 – Jan 2), and Summer Vacation (April–May).',
            ],
            [
                'source' => 'School Directory',
                'content' => 'Contact details: Phone +91 480 282 5678, Email info@abcpublicschool.edu.in, Admissions Desk admissions@abcpublicschool.edu.in. Address: Koodalmanikyam Road, Irinjalakuda, Thrissur, Kerala 680121. Principal: Dr. Meera Nair — Principal meeting hours are 10:00 AM to 12:00 PM on weekdays (Monday to Friday) by prior appointment through the school office.',
            ],
        ];
    }

    /**
     * Keyword fallback responder when AI provider is temporarily unreachable.
     *
     * @return array{answer: string, sources: array<int, string>, answered: bool}
     */
    public function answerDemoQuestion(string $schoolCode, string $question): array
    {
        if (strtoupper($schoolCode) !== 'SCHOOL_001') {
            return [
                'answer' => "I'm sorry, I couldn't find that information in the school's available resources. Please contact the school administration for assistance.",
                'sources' => [],
                'answered' => false,
            ];
        }

        $q = mb_strtolower(trim($question));

        if (preg_match('/[\x{0D00}-\x{0D7F}]/u', $question) === 1) {
            if (str_contains($question, 'അഡ്മിഷൻ') || str_contains($question, 'പ്രവേശനം')) {
                return [
                    'answer' => 'ഇരിങ്ങാലക്കുട (തൃശ്ശൂർ) ABC പബ്ലിക് സ്കൂളിൽ നഴ്‌സറി മുതൽ ക്ലാസ് IX വരെയും ക്ലാസ് XI-ലേക്കും ജനുവരി മുതൽ പ്രവേശനം ആരംഭിക്കുന്നു. ജനന സർട്ടിഫിക്കറ്റ്, ട്രാൻസ്ഫർ സർട്ടിഫിക്കറ്റ് (TC), മാർക്ക് ലിസ്റ്റ്, 3 പാസ്‌പോർട്ട് സൈസ് ഫോട്ടോകൾ എന്നിവ ആവശ്യമാണ്. കൂടുതൽ വിവരങ്ങൾക്ക് +91 480 282 5678 എന്ന നമ്പറിൽ ബന്ധപ്പെടുക.',
                    'sources' => ['Admission Guidelines 2026–27'],
                    'answered' => true,
                ];
            }

            if (str_contains($question, 'ഫീസ്')) {
                return [
                    'answer' => 'ABC പബ്ലിക് സ്കൂളിലെ വാർഷിക ഫീസ്: കിൻ്റർഗാർട്ടൻ ₹28,000, പ്രൈമറി (I–V) ₹34,000, മിഡിൽ (VI–VIII) ₹38,000, ഹൈസ്കൂൾ (IX–XII) ₹44,000 എന്നിങ്ങനെയാണ്. മൂന്ന് തവണകളായി ഫീസ് അടയ്ക്കാവുന്നതാണ്.',
                    'sources' => ['Fee Structure Circular 2026–27'],
                    'answered' => true,
                ];
            }

            return [
                'answer' => 'നമസ്കാരം! ഇരിങ്ങാലക്കുട ABC പബ്ലിക് സ്കൂൾ AI അസിസ്റ്റന്റിലേക്ക് സ്വാഗതം. അഡ്മിഷൻ, ഫീസ്, സ്കൂൾ സമയം, സൗകര്യങ്ങൾ, ബസ് റൂട്ടുകൾ എന്നിവയെക്കുറിച്ച് ചോദിക്കാവുന്നതാണ്.',
                'sources' => ['School Profile'],
                'answered' => true,
            ];
        }

        $entries = [
            [
                'patterns' => ['/\bdocuments?\b/u', '/\bsubmit\b/u', '/\bcertificates?\b/u', '/\btc\b/u', '/\btransfer\b/u', '/\bbirth\b/u'],
                'answer' => "According to ABC Public School's admission guidelines, please submit:\n• Birth Certificate (original for verification + copy)\n• Previous school Transfer Certificate (TC) for Class II and above\n• Last academic year's report card / progress report\n• 3 recent passport-size photographs\n• Aadhaar copy of student and parents (optional for KYC)",
                'sources' => ['Admission Guidelines 2026–27'],
            ],
            [
                'patterns' => ['/admission/u', '/\bapply\b/u', '/enroll/u', '/\bjoin\b/u', '/nursery/u', '/\blkg\b/u', '/\bukg\b/u', '/\bclass\s+[0-9ivx]+/u'],
                'answer' => "To apply for admission at ABC Public School, Irinjalakuda:\n• Applications for Nursery to Class IX and Class XI open in January.\n• Complete the online Admission Enquiry form or collect the prospectus from the school office (9:00 AM – 3:30 PM, Mon–Fri).\n• Shortlisted applicants are invited for an interaction/assessment session with parents.",
                'sources' => ['Admission Guidelines 2026–27'],
            ],
            [
                'patterns' => ['/\bfees?\b/u', '/tuition/u', '/\bcost\b/u', '/payment/u', '/install?ment/u'],
                'answer' => "ABC Public School Annual Fee Structure:\n• Kindergarten (LKG & UKG): ₹28,000 / year\n• Primary (Classes I–V): ₹34,000 / year\n• Middle School (Classes VI–VIII): ₹38,000 / year\n• High & Senior Secondary (Classes IX–XII): ₹44,000 / year\n\nFees are payable in 3 term instalments (June, October, January). School bus fees are separate based on distance.",
                'sources' => ['Fee Structure Circular 2026–27'],
            ],
            [
                'patterns' => ['/timings?/u', '/\bhours\b/u', '/\bschedule\b/u', '/\bbell\b/u'],
                'answer' => "School Timings:\n• Classes I to XII: 8:45 AM – 3:15 PM (Monday to Friday)\n• Kindergarten (LKG & UKG): 9:00 AM – 12:45 PM\n• School Office: 8:30 AM – 4:00 PM (Mon–Sat, closed on 2nd Saturdays)",
                'sources' => ['School Handbook'],
            ],
            [
                'patterns' => ['/facilit/u', '/\blabs?\b/u', '/library/u', '/sports?/u', '/computer/u', '/robotics/u', '/smart\s+class/u', '/playground/u', '/campus/u'],
                'answer' => "ABC Public School Campus Facilities (Irinjalakuda):\n• Smart interactive classrooms with digital boards\n• Dedicated Physics, Chemistry, Biology, Computer & Robotics labs\n• 12,000+ book library & reading hall\n• Football ground, basketball court & indoor auditorium\n• 24/7 CCTV surveillance & trained medical infirmary nurse",
                'sources' => ['School Prospectus'],
            ],
            [
                'patterns' => ['/transport/u', '/\bbus(es)?\b/u', '/\broute/u', '/pickup/u'],
                'answer' => "Yes! ABC Public School operates 14 GPS-enabled buses covering Irinjalakuda Town, Kallettumkara, Chalakudy, Kodungallur, Mala, Pudukkad, Ollur, Triprayar, and Thrissur Town.",
                'sources' => ['Transport & Bus Route Policy'],
            ],
            [
                'patterns' => ['/contact/u', '/principal/u', '/\bphone\b/u', '/\bemail\b/u', '/address/u', '/location/u', '/where/u'],
                'answer' => "Contact ABC Public School:\n• Phone: +91 480 282 5678\n• Email: info@abcpublicschool.edu.in\n• Address: Koodalmanikyam Road, Irinjalakuda, Thrissur, Kerala 680121\n• Principal Meeting Hours: 10:00 AM – 12:00 PM (Mon–Fri, by prior appointment)",
                'sources' => ['School Directory'],
            ],
            [
                'patterns' => ['/calendar/u', '/academic\s+year/u', '/holiday/u', '/vacation/u', '/\bexams?\b/u'],
                'answer' => "Academic Calendar Highlights:\n• Academic Year: June to March (Term I: June–Oct, Term II: Nov–March)\n• Onam, Thrissur Pooram & Christmas vacations follow the Kerala CBSE calendar\n• Summer Vacation: April & May",
                'sources' => ['Academic Calendar 2026–27'],
            ],
            [
                'patterns' => ['/history/u', '/\babout\b/u', '/established/u', '/founded/u', '/vision/u'],
                'answer' => "Established in 2004, ABC Public School (Irinjalakuda, Thrissur, Kerala) is a CBSE-affiliated co-educational institution focused on academic excellence, STEM innovation, sports, and values-based education.",
                'sources' => ['School Profile'],
            ],
        ];

        foreach ($entries as $entry) {
            foreach ($entry['patterns'] as $pattern) {
                if (preg_match($pattern, $q) === 1) {
                    $matchedEntries[] = $entry;
                    break;
                }
            }
        }

        if (!empty($matchedEntries)) {
            $answers = [];
            $sources = [];
            foreach (array_slice($matchedEntries, 0, 2) as $m) {
                $answers[] = $m['answer'];
                foreach ($m['sources'] as $s) {
                    $sources[] = $s;
                }
            }
            return [
                'answer' => implode("\n\n", $answers),
                'sources' => array_values(array_unique($sources)),
                'answered' => true,
            ];
        }

        return [
            'answer' => "I'm sorry, I don't have that specific detail in our school resources. Please contact our school support desk at +91 480 282 5678 or email info@abcpublicschool.edu.in (Mon–Sat, 8:30 AM – 4:00 PM) for direct assistance.",
            'sources' => [],
            'answered' => false,
        ];
    }
}
