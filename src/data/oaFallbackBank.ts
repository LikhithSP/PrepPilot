export type OACategory =
  | 'Quantitative Aptitude'
  | 'Logical Reasoning'
  | 'Verbal Ability'
  | 'OOPS'
  | 'DBMS'
  | 'OS'
  | 'Computer Networks';

export interface OAMcqQuestion {
  id: string;
  category: OACategory;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export const OA_FALLBACK_BANK: OAMcqQuestion[] = [
  // Quantitative Aptitude (8)
  {
    id: 'oa-q-1',
    category: 'Quantitative Aptitude',
    question: 'A train 180 meters long passes a pole in 9 seconds. What is its speed in km/hr?',
    options: ['64 km/hr', '72 km/hr', '80 km/hr', '54 km/hr'],
    correctIndex: 1,
    explanation: 'Speed = 180/9 = 20 m/s = 20 × (18/5) = 72 km/hr.',
  },
  {
    id: 'oa-q-2',
    category: 'Quantitative Aptitude',
    question: 'If the cost price of 20 articles is equal to the selling price of 16 articles, what is the profit percentage?',
    options: ['20%', '25%', '30%', '16%'],
    correctIndex: 1,
    explanation: 'Profit % = ((20 - 16) / 16) × 100 = 25%.',
  },
  {
    id: 'oa-q-3',
    category: 'Quantitative Aptitude',
    question: 'A and B can complete a task in 12 days and 15 days respectively. Working together, in how many days will they finish the task?',
    options: ['6.67 days', '7.5 days', '5.5 days', '8 days'],
    correctIndex: 0,
    explanation: 'Combined rate = 1/12 + 1/15 = 9/60 = 3/20, so time = 20/3 ≈ 6.67 days.',
  },
  {
    id: 'oa-q-4',
    category: 'Quantitative Aptitude',
    question: 'What is the compound interest on $10,000 at 10% per annum for 2 years, compounded annually?',
    options: ['$2,000', '$2,100', '$2,200', '$1,900'],
    correctIndex: 1,
    explanation: 'Amount = 10000 × (1.1)^2 = 12100. CI = 12100 - 10000 = $2,100.',
  },
  {
    id: 'oa-q-5',
    category: 'Quantitative Aptitude',
    question: 'Two dice are thrown simultaneously. What is the probability of getting a sum of 7?',
    options: ['1/12', '1/6', '1/9', '5/36'],
    correctIndex: 1,
    explanation: 'Favorable pairs: (1,6),(2,5),(3,4),(4,3),(5,2),(6,1) = 6 out of 36 = 1/6.',
  },
  {
    id: 'oa-q-6',
    category: 'Quantitative Aptitude',
    question: 'The average of 5 consecutive odd numbers is 27. What is the largest of these numbers?',
    options: ['29', '31', '33', '35'],
    correctIndex: 1,
    explanation: 'The middle (3rd) number is 27, so the numbers are 23, 25, 27, 29, 31.',
  },
  {
    id: 'oa-q-7',
    category: 'Quantitative Aptitude',
    question: 'A mixture of 40 liters of milk and water contains 10% water. How much water must be added to make water 20% in the new mixture?',
    options: ['4 liters', '5 liters', '6 liters', '8 liters'],
    correctIndex: 1,
    explanation: 'Milk = 36 L (constant). For 36 L to be 80%, total = 45 L, so add 45 - 40 = 5 liters.',
  },
  {
    id: 'oa-q-8',
    category: 'Quantitative Aptitude',
    question: 'In a class of 60 students, 40% are girls. If the average weight of boys is 62 kg and girls is 52 kg, what is the class average weight?',
    options: ['56 kg', '58 kg', '57 kg', '59 kg'],
    correctIndex: 1,
    explanation: 'Girls = 24, Boys = 36. Total = 36×62 + 24×52 = 2232 + 1248 = 3480. Avg = 3480/60 = 58 kg.',
  },

  // Logical Reasoning (6)
  {
    id: 'oa-l-1',
    category: 'Logical Reasoning',
    question: 'Find the next number in the series: 3, 9, 27, 81, ?',
    options: ['162', '243', '324', '216'],
    correctIndex: 1,
    explanation: 'Each term is multiplied by 3: 81 × 3 = 243.',
  },
  {
    id: 'oa-l-2',
    category: 'Logical Reasoning',
    question: 'If "CLOUD" is coded as "DMPVE", how is "TRACE" coded?',
    options: ['USBDF', 'USBDE', 'URBDF', 'VSBDF'],
    correctIndex: 0,
    explanation: 'Each letter shifts forward by +1 in the alphabet: T->U, R->S, A->B, C->D, E->F.',
  },
  {
    id: 'oa-l-3',
    category: 'Logical Reasoning',
    question: 'Pointing to a photograph, Maya said, "He is the son of the only daughter of my grandfather." How is Maya related to the man in the photo?',
    options: ['Sister', 'Cousin', 'Aunt', 'Mother'],
    correctIndex: 0,
    explanation: 'Only daughter of Maya’s grandfather is Maya’s mother; her son is Maya’s brother, so Maya is his sister.',
  },
  {
    id: 'oa-l-4',
    category: 'Logical Reasoning',
    question: 'Statements: All servers are nodes. Some nodes are clusters. Conclusion I: Some servers are clusters. Conclusion II: All clusters are nodes.',
    options: ['Only I follows', 'Only II follows', 'Both I and II follow', 'Neither I nor II follows'],
    correctIndex: 3,
    explanation: 'Neither conclusion is guaranteed from the given Venn diagram possibilities.',
  },
  {
    id: 'oa-l-5',
    category: 'Logical Reasoning',
    question: 'A person walks 5 km North, turns right and walks 3 km, turns right again and walks 5 km. In which direction is he from the starting point?',
    options: ['North', 'East', 'West', 'South'],
    correctIndex: 1,
    explanation: '5 km North and 5 km South cancel out vertically, leaving 3 km East of the start.',
  },
  {
    id: 'oa-l-6',
    category: 'Logical Reasoning',
    question: 'Find the odd one out: 121, 144, 169, 196, 224, 256.',
    options: ['144', '196', '224', '256'],
    correctIndex: 2,
    explanation: 'All others are perfect squares (11^2, 12^2, 13^2, 14^2, 16^2); 224 is not (15^2 = 225).',
  },

  // Verbal Ability (6)
  {
    id: 'oa-v-1',
    category: 'Verbal Ability',
    question: 'Choose the word closest in meaning to "PRAGMATIC":',
    options: ['Idealistic', 'Practical', 'Ambiguous', 'Stubborn'],
    correctIndex: 1,
    explanation: 'Pragmatic means dealing with things sensibly and realistically (practical).',
  },
  {
    id: 'oa-v-2',
    category: 'Verbal Ability',
    question: 'Choose the antonym of "EPHEMERAL":',
    options: ['Transient', 'Fleeting', 'Perpetual', 'Fragile'],
    correctIndex: 2,
    explanation: 'Ephemeral means short-lived; perpetual means lasting forever.',
  },
  {
    id: 'oa-v-3',
    category: 'Verbal Ability',
    question: 'Identify the grammatically correct sentence:',
    options: [
      'Neither the manager nor the engineers was notified.',
      'Neither the manager nor the engineers were notified.',
      'Neither the manager or the engineers were notified.',
      'Neither the manager nor the engineers has been notified.',
    ],
    correctIndex: 1,
    explanation: 'With "neither...nor", the verb agrees with the nearer subject ("engineers" -> "were").',
  },
  {
    id: 'oa-v-4',
    category: 'Verbal Ability',
    question: 'Fill in the blank: The microservices migration was completed ahead of schedule, _____ initial concerns about latency.',
    options: ['despite', 'although', 'because', 'unless'],
    correctIndex: 0,
    explanation: '"Despite" is a preposition used before a noun phrase ("initial concerns").',
  },
  {
    id: 'oa-v-5',
    category: 'Verbal Ability',
    question: 'What does the idiom "burn the midnight oil" mean?',
    options: [
      'Waste valuable resources',
      'Work or study late into the night',
      'Start a conflict intentionally',
      'Give up too early',
    ],
    correctIndex: 1,
    explanation: 'It means working late at night.',
  },
  {
    id: 'oa-v-6',
    category: 'Verbal Ability',
    question: 'Select the correctly spelled word:',
    options: ['Accomodate', 'Acommodate', 'Accommodate', 'Accommoddate'],
    correctIndex: 2,
    explanation: '"Accommodate" has double c and double m.',
  },

  // OOPS (5)
  {
    id: 'oa-oops-1',
    category: 'OOPS',
    question: 'Which OOPS concept allows a subclass to provide a specific implementation of a method already defined in its superclass?',
    options: ['Method Overloading', 'Method Overriding', 'Encapsulation', 'Composition'],
    correctIndex: 1,
    explanation: 'Method overriding enables runtime polymorphism by redefining a parent method in a child class.',
  },
  {
    id: 'oa-oops-2',
    category: 'OOPS',
    question: 'Which SOLID principle states that objects of a superclass should be replaceable with objects of a subclass without breaking the application?',
    options: [
      'Single Responsibility Principle',
      'Open-Closed Principle',
      'Liskov Substitution Principle',
      'Dependency Inversion Principle',
    ],
    correctIndex: 2,
    explanation: 'Liskov Substitution Principle (LSP) guarantees behavioral subtyping.',
  },
  {
    id: 'oa-oops-3',
    category: 'OOPS',
    question: 'In C++, why should a base class destructor typically be declared virtual when using inheritance?',
    options: [
      'To speed up object creation',
      'To ensure derived class destructors are called when deleting via a base pointer',
      'To allow multiple constructors',
      'To prevent method overloading',
    ],
    correctIndex: 1,
    explanation: 'Without a virtual destructor, deleting a derived object through a base pointer skips the derived destructor, causing resource leaks.',
  },
  {
    id: 'oa-oops-4',
    category: 'OOPS',
    question: 'Which access modifier restricts member visibility strictly to the defining class (and friends in C++) while hiding it from subclasses?',
    options: ['public', 'protected', 'private', 'internal'],
    correctIndex: 2,
    explanation: 'Private members are inaccessible directly from derived classes.',
  },
  {
    id: 'oa-oops-5',
    category: 'OOPS',
    question: 'What is the main difference between an Interface (pure abstract contract) and an Abstract Class in Java/C#?',
    options: [
      'Abstract classes cannot have any concrete methods',
      'A class can implement multiple interfaces but typically inherits from one abstract class',
      'Interfaces can hold mutable instance state fields',
      'Abstract classes cannot have constructors',
    ],
    correctIndex: 1,
    explanation: 'Java/C# support implementing multiple interfaces, whereas single class inheritance applies to abstract classes.',
  },

  // DBMS (5)
  {
    id: 'oa-dbms-1',
    category: 'DBMS',
    question: 'Which Normal Form eliminates transitive dependencies of non-key attributes on the primary key?',
    options: ['1NF', '2NF', '3NF', 'BCNF'],
    correctIndex: 2,
    explanation: 'Third Normal Form (3NF) removes transitive functional dependencies.',
  },
  {
    id: 'oa-dbms-2',
    category: 'DBMS',
    question: 'In ACID properties, which property guarantees that committed transactions survive power failures or system crashes?',
    options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'],
    correctIndex: 3,
    explanation: 'Durability ensures committed data is persisted permanently (e.g., via Write-Ahead Logging).',
  },
  {
    id: 'oa-dbms-3',
    category: 'DBMS',
    question: 'What data structure is most commonly used by relational databases (like PostgreSQL and MySQL InnoDB) for standard indexes?',
    options: ['Trie', 'B+ Tree', 'AVL Tree', 'Adjacency List'],
    correctIndex: 1,
    explanation: 'B+ Trees optimize disk block reads and support efficient range scans and equality lookups.',
  },
  {
    id: 'oa-dbms-4',
    category: 'DBMS',
    question: 'Which SQL isolation level prevents dirty reads and non-repeatable reads, but may still allow phantom reads?',
    options: ['Read Uncommitted', 'Read Committed', 'Repeatable Read', 'Serializable'],
    correctIndex: 2,
    explanation: 'Under standard SQL-92 definitions, Repeatable Read prevents dirty and non-repeatable reads, while Serializable also prevents phantom reads.',
  },
  {
    id: 'oa-dbms-5',
    category: 'DBMS',
    question: 'What is the difference between WHERE and HAVING clauses in SQL?',
    options: [
      'WHERE filters groups; HAVING filters rows',
      'WHERE filters individual rows before grouping; HAVING filters aggregated groups',
      'HAVING can only be used without GROUP BY',
      'WHERE is executed after ORDER BY',
    ],
    correctIndex: 1,
    explanation: 'WHERE filters rows prior to GROUP BY; HAVING filters grouped results using aggregate conditions.',
  },

  // OS (5)
  {
    id: 'oa-os-1',
    category: 'OS',
    question: 'Which of the following is NOT one of the four Coffman conditions required for a deadlock?',
    options: ['Mutual Exclusion', 'Hold and Wait', 'Preemption', 'Circular Wait'],
    correctIndex: 2,
    explanation: 'The four conditions are Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.',
  },
  {
    id: 'oa-os-2',
    category: 'OS',
    question: 'What happens during a "thrashing" state in virtual memory management?',
    options: [
      'CPU utilization reaches 100% due to compute-bound jobs',
      'The system spends more time swapping pages between RAM and disk than executing instructions',
      'All threads enter a deadlocked spinlock',
      'The TLB cache size doubles dynamically',
    ],
    correctIndex: 1,
    explanation: 'Thrashing occurs when excessive page faults force constant paging I/O, collapsing throughput.',
  },
  {
    id: 'oa-os-3',
    category: 'OS',
    question: 'Which CPU scheduling algorithm can suffer from starvation of long processes?',
    options: ['Round Robin', 'First-Come, First-Served (FCFS)', 'Shortest Job First (SJF)', 'FIFO'],
    correctIndex: 2,
    explanation: 'If short jobs keep arriving, SJF (or Priority Scheduling) can starve long-running processes.',
  },
  {
    id: 'oa-os-4',
    category: 'OS',
    question: 'What is the primary purpose of a Translation Lookaside Buffer (TLB)?',
    options: [
      'Store disk block checksums',
      'Cache recent virtual-to-physical page table translations',
      'Schedule kernel threads across CPU cores',
      'Compress swap files',
    ],
    correctIndex: 1,
    explanation: 'The TLB is a fast hardware cache that accelerates virtual address translation.',
  },
  {
    id: 'oa-os-5',
    category: 'OS',
    question: 'Which synchronization primitive allows up to N threads to access a shared resource pool concurrently?',
    options: ['Binary Mutex', 'Counting Semaphore', 'Spinlock', 'Condition Variable'],
    correctIndex: 1,
    explanation: 'A counting semaphore maintains an integer count representing available resource permits.',
  },

  // Computer Networks (5)
  {
    id: 'oa-cn-1',
    category: 'Computer Networks',
    question: 'At which layer of the OSI model do IP routing and logical addressing operate?',
    options: ['Data Link Layer (Layer 2)', 'Network Layer (Layer 3)', 'Transport Layer (Layer 4)', 'Session Layer (Layer 5)'],
    correctIndex: 1,
    explanation: 'IP operates at Layer 3 (Network Layer).',
  },
  {
    id: 'oa-cn-2',
    category: 'Computer Networks',
    question: 'What is the sequence of flags exchanged during a standard TCP connection establishment (3-way handshake)?',
    options: ['SYN -> ACK -> FIN', 'SYN -> SYN-ACK -> ACK', 'ACK -> SYN -> SYN-ACK', 'FIN -> ACK -> SYN'],
    correctIndex: 1,
    explanation: 'Client sends SYN, server replies SYN-ACK, and client confirms with ACK.',
  },
  {
    id: 'oa-cn-3',
    category: 'Computer Networks',
    question: 'Which HTTP status code indicates that the client must authenticate to gain network/resource access (unauthorized)?',
    options: ['400', '401', '403', '404'],
    correctIndex: 1,
    explanation: '401 Unauthorized indicates missing or invalid authentication credentials; 403 means authenticated but forbidden.',
  },
  {
    id: 'oa-cn-4',
    category: 'Computer Networks',
    question: 'Why does DNS primarily use UDP (port 53) for standard queries instead of TCP?',
    options: [
      'UDP encrypts DNS payloads automatically',
      'Most DNS queries fit in a single packet and avoid TCP 3-way handshake overhead',
      'TCP cannot carry domain names',
      'UDP guarantees packet ordering',
    ],
    correctIndex: 1,
    explanation: 'Single-packet request/response over UDP minimizes latency by skipping connection setup.',
  },
  {
    id: 'oa-cn-5',
    category: 'Computer Networks',
    question: 'Which protocol resolves a known IPv4 address to a physical MAC address on a local Ethernet LAN?',
    options: ['DHCP', 'ARP', 'ICMP', 'NAT'],
    correctIndex: 1,
    explanation: 'Address Resolution Protocol (ARP) maps IPv4 addresses to Layer 2 MAC addresses.',
  },
];
