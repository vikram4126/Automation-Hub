using AutomationHub.Api.Models;
using AutomationHub.Api.Services;

namespace AutomationHub.Api.Data;

public static class EmployeeSeedData
{
    public static List<UserStat> BuildEmployees()
    {
        var list = new List<UserStat>
        {
            Emp("22411", "Krishna Venkatrangan", "krishnavenkatrangan", "krishnavenkatrangan@kpmg.com", "Management", "Shantanu Rawat", "Director", "Management", "Bangalore", "Leadership", 1800, 3, 6, 320),
            Emp("23153", "Parthasarthy Venkatesh", "parthasarathyv", "parthasarathyv@kpmg.com", "Operations", "Kumaran Devarajan", "Assistant Manager", "Operations", "Gurugram", "Leadership", 1450, 2, 10, 280),
            Emp("23444", "Muralikrishnan Narayanasamy", "muralikrishnan", "muralikrishnan@kpmg.com", "CREATE: Resourcing", "Rajesh Valmiki", "Team Leader", "Resourcer", "Bangalore", "Employee", 600, 0, 2, 80),
            Emp("32623", "Muhammed Hidayathulla", "mhidayathulla", "mhidayathulla@kpmg.com", "CREATE: Resourcing", "Rajesh Valmiki", "Senior", "Resourcer", "Bangalore", "Employee", 300, 0, 1, 40),
            Emp("36759", "Dinakaran V", "dinakaranv", "dinakaranv@kpmg.com", "Artworking", "Vinod Kumar", "Senior", "Artworker", "Bangalore", "Employee", 450, 0, 2, 60),
            Emp("38694", "Vikram Kumar", "vikramkumar4", "vikramkumar4@kpmg.com", "Digital", "Shantanu Rawat", "Team Leader", "Front end developer", "Gurugram", "System Admin", 4500, 12, 34, 850),
            Emp("39299", "Bappaditya Chowdhury", "bappaditya", "bappaditya@kpmg.com", "Illustration", "Solomon Sam", "Team Leader", "Illustrator", "Gurugram", "Employee", 520, 1, 2, 70),
            Emp("39960", "Revathi Shanmugam", "rshanmugam1", "rshanmugam1@kpmg.com", "Design", "Monam", "Senior", "Designer", "Bangalore", "Employee", 380, 0, 2, 45),
            Emp("39966", "Arun Alagarsamy", "arunalagarsamy", "arunalagarsamy@kpmg.com", "Design", "Monam", "Senior", "Designer", "Bangalore", "Leadership", 720, 1, 4, 110),
            Emp("39976", "Yuwaraj Bahadur", "yuwarajbahadur", "yuwarajbahadur@kpmg.com", "PM & Resourcing", "Ses Priye", "Team Leader", "Front end developer", "Bangalore", "Leadership", 3800, 8, 22, 620),
            Emp("57240", "Monam", "monam", "monam@kpmg.com", "Design", "Ashok Yadav", "Assistant Manager", "Sr. Designer", "Gurugram", "Leadership", 1250, 2, 5, 190),
            Emp("48145", "Kubendran J", "kubendranj", "kubendranj@kpmg.com", "Design", "Ashok Yadav", "Assistant Manager", "Sr. Designer", "Bangalore", "Leadership", 1100, 2, 4, 170),
            Emp("48398", "Prabhu Arumugam", "parumugam1", "parumugam1@kpmg.com", "Artworking", "Ashok Yadav", "Senior", "Designer", "Bangalore", "Employee", 290, 0, 1, 35),
            Emp("52777", "Ninu Francis", "ninufrancis", "ninufrancis@kpmg.com", "CREATE: Resourcing", "Rajesh Valmiki", "Senior", "Resourcer", "Bangalore", "Employee", 310, 0, 1, 40),
            Emp("56635", "Mohamed Iqbal Noorulla", "iqbalmohamed", "iqbalmohamed@kpmg.com", "Automation", "Parthasarthy Venkatesh", "Senior", "VBA/VSTO specialist", "Bangalore", "Developer", 2750, 6, 18, 510),
            Emp("76492", "Shantanu Rana", "shantanurana", "shantanurana@kpmg.com", "Digital", "Shantanu Rawat", "Senior", "Front end developer", "Gurugram", "Developer", 3200, 5, 40, 590),
            Emp("57214", "Machender Nath", "machendernath", "machendernath@kpmg.com", "E-Comms", "Yuwaraj Bahadur", "Senior Analyst", "Artworker", "Bangalore", "Employee", 240, 0, 1, 30),
            Emp("67519", "Sukhvinder Singh", "sukhvindersingh", "sukhvindersingh@kpmg.com", "Digital", "Shantanu Rawat", "Senior", "Front end developer", "Gurugram", "Developer", 2900, 6, 15, 480),
            Emp("68357", "Ganesh Kumar", "ganeshkumar1", "ganeshkumar1@kpmg.com", "Design", "Kubendran J", "Senior", "Designer", "Bangalore", "Employee", 210, 0, 1, 25),
            Emp("69033", "Vinica Balasingham", "vbalasingham", "vbalasingham@kpmg.com", "Design", "Monam", "Senior Analyst", "Designer", "Bangalore", "Employee", 190, 0, 1, 20),
            Emp("72685", "Ses Priye", "sespriye", "sespriye@kpmg.com", "PM & Resourcing", "Solomon Sam", "Assistant Manager", "Full stack developer", "Bangalore", "Leadership", 2600, 7, 14, 440),
            Emp("99762", "Saravanan S", "saravanans3", "saravanans3@kpmg.com", "Artworking", "Vinod Kumar", "Senior", "Artworker", "Bangalore", "Employee", 180, 0, 1, 20),
            Emp("92100", "Abhineet Kumar", "abhineetkumar1", "abhineetkumar1@kpmg.com", "Artworking", "Ashok Yadav", "Assistant Manager", "Sr. Designer", "Gurugram", "Leadership", 980, 1, 4, 140),
            Emp("92733", "Solomon Sam", "solomonpsam", "solomonpsam@kpmg.com", "Brand", "Kumaran Devarajan", "Manager", "Conceptual Designer", "Bangalore", "Leadership", 1650, 3, 8, 260),
            Emp("92871", "Niraj Kannary", "nirajkannary", "nirajkannary@kpmg.com", "Animation & Motion", "Solomon Sam", "Senior", "Motion Designer", "Bangalore", "Employee", 220, 0, 1, 28),
            Emp("93918", "Vijayakumar Rathinavel", "vijayakumar3", "vijayakumar3@kpmg.com", "Automation", "Parthasarthy Venkatesh", "Senior", "VBA/VSTO specialist", "Bangalore", "Developer", 2450, 5, 16, 460),
            Emp("94550", "Jeevarathinam R", "rjeevarathinam", "rjeevarathinam@kpmg.com", "Animation & Motion", "Solomon Sam", "Senior", "Sr. Designer", "Bangalore", "Employee", 160, 0, 0, 18),
            Emp("96326", "Vinod Kumar", "vinodkumars1", "vinodkumars1@kpmg.com", "Artworking", "Ashok Yadav", "Assistant Manager", "Sr. Designer", "Bangalore", "Leadership", 920, 1, 3, 130),
            Emp("98075", "Bajarang Kumar", "bajarangkumar", "bajarangkumar@kpmg.com", "Artworking", "Kubendran J", "Senior Analyst", "Artworker", "Bangalore", "Employee", 140, 0, 0, 15),
            Emp("97724", "Harshitha G", "harshithag1", "harshithag1@kpmg.com", "Design", "Sakthikumar A", "Senior Analyst", "Designer", "Bangalore", "Employee", 130, 0, 0, 15),
            Emp("99755", "Thiruppathi R", "thiruppathir", "thiruppathir@kpmg.com", "Artworking", "Vinod Kumar", "Senior Analyst", "Artworker", "Bangalore", "Employee", 120, 0, 0, 12),
            Emp("45541", "Ashok Yadav", "ashokyadav", "ashokyadav@kpmg.com", "Design", "Kumaran Devarajan", "Manager", "Design Lead", "Gurugram", "Leadership", 1400, 2, 6, 210),
            Emp("102777", "Chandrasekar komahan", "chandrasekark", "chandrasekark@kpmg.com", "Digital", "Yuwaraj Bahadur", "Senior Analyst", "UX/UI Designer", "Bangalore", "Developer", 1500, 5, 6, 210),
            Emp("108561", "Sivani Singh", "sivanisingh", "sivanisingh1@kpmg.com", "Digital", "Shantanu Rawat", "Senior Analyst", "UX/UI Designer", "Gurugram", "Developer", 1150, 3, 4, 160),
            Emp("109387", "Avinash Deepak", "avinashdeepak", "avinashdeepak@kpmg.com", "Design", "Abhineet Kumar", "Senior", "Artworker", "Bangalore", "Employee", 110, 0, 0, 12),
            Emp("117663", "Gouranga Nayak", "gouranganayak", "gouranganayak@kpmg.com", "Design", "Ameen Rehman", "Senior", "Designer", "Bangalore", "Employee", 105, 0, 0, 10),
            Emp("118459", "Akshay R", "akshayr2", "akshayr2@kpmg.com", "Design", "Solomon Sam", "Senior Analyst", "Artworker", "Bangalore", "Employee", 100, 0, 0, 10),
            Emp("120218", "Daljit Kaur", "daljitkaur1", "daljitkaur1@kpmg.com", "Digital", "Ses Priye", "Senior", "Umbraco Developer", "Gurugram", "Developer", 1720, 4, 8, 290),
            Emp("122902", "Kiran Kumar", "kiranb", "kiranb@kpmg.com", "Digital", "Ses Priye", "Senior", "Full stack developer", "Bangalore", "Developer", 2100, 2, 18, 320),
            Emp("123602", "Vishwanath Pratap Singh", "vishwanathsingh1", "vishwanathsingh1@kpmg.com", "CREATE: Resourcing", "Rajesh Valmiki", "Senior Analyst", "Resourcer", "Bangalore", "Employee", 90, 0, 0, 10),
            Emp("124362", "Soumik Das", "soumikdas5", "soumikdas5@kpmg.com", "Design", "Ashok Yadav", "Team Leader", "Conceptual Designer", "Bangalore", "Leadership", 840, 1, 3, 120),
            Emp("125839", "Simran Arora", "simranarora3", "simranarora3@kpmg.com", "Design", "Kubendran J", "Senior", "Designer", "Gurugram", "Employee", 95, 0, 0, 10),
            Emp("131035", "Ameen Rehman", "ameenrehman", "ameenrehman@kpmg.com", "Design", "Monam", "Senior", "Sr. Designer", "Gurugram", "Leadership", 760, 1, 3, 105),
            Emp("131379", "Arvind Bhagwat", "arvindbhagwat", "arvindbhagwat@kpmg.com", "Design", "Solomon Sam", "Senior", "Sr. Designer", "Bangalore", "Employee", 85, 0, 0, 10),
            Emp("138909", "VIGNESH M R", "vigneshmr", "vigneshmr@kpmg.com", "Artworking", "Vinod Kumar", "Senior Analyst", "Artworker", "Bangalore", "Employee", 80, 0, 0, 8),
            Emp("143991", "Karthik M R", "karthikmr1", "karthikmr1@kpmg.com", "Design", "Monam", "Senior Analyst", "Designer", "Bangalore", "Employee", 75, 0, 0, 8),
            Emp("108629", "Nithya B R", "nithyabr", "nithyabr@kpmg.com", "E-Comms", "Yuwaraj Bahadur", "Senior Analyst", "Ecomm specialist", "Bangalore", "Developer", 960, 2, 6, 150),
            Emp("148508", "Namitha Chandrakumar", "namithac", "namithac@kpmg.com", "Creative Strategy", "Solomon Sam", "Senior", "Designer", "Bangalore", "Employee", 70, 0, 0, 8),
            Emp("129766", "Prateek Singh", "prateeksingh4", "prateeksingh4@kpmg.com", "Artworking", "Abhineet Kumar", "Business Associate", "Designer", "Gurugram", "Employee", 65, 0, 0, 6),
            Emp("158443", "Kumaran Devarajan", "dkumaran", "dkumaran@kpmg.com", "Management", "Krishna Venkatrangan", "Associate Director", "Management", "Bangalore", "Leadership", 1600, 3, 6, 240),
            Emp("160602", "Rashmita Nayak", "rashmitanayak", "rashmitanayak@kpmg.com", "Digital", "Yuwaraj Bahadur", "Senior Analyst", "UX/UI Designer", "Bangalore", "Developer", 890, 2, 4, 130),
            Emp("161030", "Vikash A", "vikash2", "vikash2@kpmg.com", "Artworking", "Abhineet Kumar", "Business Associate", "Designer", "Bangalore", "Employee", 60, 0, 0, 6),
            Emp("165080", "Dhamodharan", "dhamodharan", "dhamodharan@kpmg.com", "Artworking", "Vinod Kumar", "Senior Analyst", "Designer", "Bangalore", "Employee", 55, 0, 0, 5),
            Emp("167639", "Revathi Palanivel", "revathip", "revathip@kpmg.com", "Artworking", "Arun Alagarsamy", "Senior Analyst", "Designer", "Bangalore", "Employee", 50, 0, 0, 5),
            Emp("167980", "Prigith Raj", "prigithraj", "prigithraj@kpmg.com", "Design", "Ashok Yadav", "Senior", "Sr. Designer", "Bangalore", "Employee", 50, 0, 0, 5),
            Emp("169569", "Sankar Marimuthu", "sankarmarimuthu", "sankarmarimuthu@kpmg.com", "Design", "Monam", "Senior", "Sr. Designer", "Bangalore", "Employee", 45, 0, 0, 5),
            Emp("169661", "V Vijithkhanna", "vvijithkhanna", "vvijithkhanna@kpmg.com", "Artworking", "Vinod Kumar", "Senior", "Sr. Designer", "Bangalore", "Employee", 45, 0, 0, 5),
            Emp("171516", "Logesh", "logesh", "logesh@kpmg.com", "Artworking", "Sakthikumar A", "Senior", "Sr. Designer", "Bangalore", "Employee", 40, 0, 0, 4),
            Emp("171743", "Sivasankar. J", "sivasankarj", "sivasankarj@kpmg.com", "Artworking", "Solomon Sam", "Business Associate", "Artworker", "Bangalore", "Employee", 40, 0, 0, 4),
            Emp("173464", "Ajas Ahamed N", "najasahamed", "najasahamed@kpmg.com", "Artworking", "Soumik Das", "Senior Analyst", "Artworker", "Bangalore", "Employee", 35, 0, 0, 4),
            Emp("176356", "Ganesh Lal Agrawalla", "ganeshlala", "ganeshlala@kpmg.com", "Artworking", "Solomon Sam", "Senior", "Artworker", "Gurugram", "Employee", 35, 0, 0, 4),
            Emp("91596", "Jithin Soman", "jithinsoman", "jithinsoman@kpmg.com", "Illustration", "Solomon Sam", "Senior", "Illustrator", "Bangalore", "Employee", 30, 0, 0, 4),
            Emp("54691", "Balaji L", "balajil", "balajil@kpmg.com", "CREATE: Resourcing", "Kumaran Devarajan", "Assistant Manager", "Resourcer", "Bangalore", "Employee", 30, 0, 0, 4),
            Emp("178391", "Jessica Maria Joshua", "jessicamariaj", "jessicamariaj@kpmg.com", "Artworking", "Abhineet Kumar", "Senior Analyst", "Artworker", "Bangalore", "Employee", 25, 0, 0, 2),
            Emp("179839", "Shreya Vats", "shreyavats", "shreyavats@kpmg.com", "Artworking", "Abhineet Kumar", "Senior Analyst", "Artworker", "Gurugram", "Employee", 25, 0, 0, 2),
            Emp("132354", "Gowthaman S", "gowthamans", "gowthamans@kpmg.com", "Motion & Illustration", "Solomon Sam", "Senior Analyst", "Motion Designer", "Bangalore", "Employee", 20, 0, 0, 2),
            Emp("36758", "Ramanathan Subramaniam", "ramanathan", "ramanathan@kpmg.com", "Marketing & Internal", "Sakthikumar A", "Senior Analyst", "Artworker", "Bangalore", "Employee", 20, 0, 0, 2),

            // Managers & Practice Leadership referenced in Org hierarchy
            Emp(null, "Ritesh Chopra", "riteshchopra", "riteshchopra@kpmg.com", "Management", null, "Partner", "Management", "Gurugram", "Leadership", 2500, 5, 10, 420),
            Emp(null, "Shantanu Rawat", "shantanurawat", "shantanurawat@kpmg.com", "Management", "Ritesh Chopra", "Associate Partner", "Management", "Gurugram", "Leadership", 1900, 4, 9, 340),
            Emp(null, "Sathiya Ayyan", "sathiyaayyan", "sathiyaayyan@kpmg.com", "Management", "Krishna Venkatrangan", "Associate Director", "Management", "Bangalore", "Leadership", 1550, 3, 5, 220),
            Emp(null, "Rajesh Valmiki", "rajeshvalmiki", "rajeshvalmiki@kpmg.com", "CREATE: Resourcing", "Kumaran Devarajan", "Manager", "Management", "Bangalore", "Leadership", 850, 1, 3, 120),
            Emp(null, "Sakthikumar A", "sakthikumara", "sakthikumara@kpmg.com", "Design", "Kumaran Devarajan", "Manager", "Management", "Bangalore", "Leadership", 800, 1, 2, 110),
        };

        var byName = list.ToDictionary(u => u.Name, StringComparer.OrdinalIgnoreCase);
        foreach (var u in list)
        {
            if (!string.IsNullOrWhiteSpace(u.ManagerName) && byName.TryGetValue(u.ManagerName, out var mgr))
            {
                u.ManagerEmail = mgr.Email;
            }
            u.PasswordHash = AuthService.HashPassword(u, AuthService.DefaultPassword);
        }

        return list;
    }

    private static UserStat Emp(
        string? empId,
        string name,
        string username,
        string email,
        string dept,
        string? managerName,
        string designation,
        string jobRole,
        string location,
        string appRole,
        int points,
        int apps,
        int flows,
        double hrsSaved) => new()
        {
            EmpId = empId,
            Name = name,
            Username = username,
            Email = email.ToLowerInvariant(),
            Department = dept,
            ManagerName = managerName,
            Designation = designation,
            JobRole = jobRole,
            Location = location,
            Role = appRole,
            Points = 0,
            Apps = 0,
            Flows = 0,
            HrsSaved = 0,
            Title = "Innovator",
            MustChangePassword = true,
            LastUpdated = DateTime.UtcNow
        };
}
