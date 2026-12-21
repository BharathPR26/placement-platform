// One concept per item, with distractors sampled from the same subject.
const topics=`C
printf|Write formatted text to standard output
scanf|Read formatted input from standard input
sizeof|Find the size of an object in bytes
strlen|Count characters in a C string before its terminating null byte
malloc|Allocate heap storage without initializing its bytes
calloc|Allocate an array and set its bytes to zero
free|Release storage previously allocated by malloc
realloc|Resize a heap allocation while preserving its initial contents on success
memmove|Copy a block of bytes safely when the source and destination overlap
fgets|Read a bounded line including spaces from a stream and retain a newline if it fits

C++
std::vector|Store a runtime-sized contiguous sequence with efficient insertion at the end
std::array|Store a fixed-size contiguous sequence whose length is part of its type
std::queue|Process items strictly in first-in first-out order
std::stack|Expose only last-in first-out push and pop operations
std::map|Keep unique keys sorted and associate each with a value
std::unordered_map|Associate keys with values using hash buckets for average constant-time lookup
std::unique_ptr|Transfer exclusive ownership of a heap object without allowing copies of the owner
std::shared_ptr|Keep a resource alive until its last owning reference is released
std::weak_ptr|Observe a shared resource without extending its lifetime or creating an ownership cycle
std::move|Cast a named object to an rvalue to enable a move overload without itself transferring data

JavaScript
const|Declare a block-scoped binding that cannot be reassigned
let|Declare a block-scoped variable that can be reassigned
typeof|Return a string describing the type of an expression
Array.map|Create an array of transformed values with one result per input element
Array.filter|Keep only elements that pass a predicate
Array.reduce|Combine values into a single accumulator using a callback
Promise.all|Wait for every promise to fulfill but reject on the first rejection
Promise.allSettled|Collect a status and outcome for every promise even if some reject
Promise.race|Adopt the first settled result whether fulfilled or rejected
Promise.any|Fulfill at the first successful result and reject only if all inputs reject

HTML and CSS
alt|Provide alternate text for an image
href|Specify the destination of a hyperlink
label|Associate a visible caption with a form control
padding|Add space between a box border and its content
margin|Add space outside a box border
display: grid|Arrange items in explicit rows and columns with grid tracks
display: flex|Arrange children along a main axis using flex growth and shrinkage
box-sizing: border-box|Include padding and borders within a declared CSS width
position: sticky|Keep an element in document flow until a scroll threshold pins it
@media|Apply style rules only when conditions such as viewport width are met

React
props|Pass read-only inputs from a parent to a child
useState|Keep a simple value across renders with a setter that requests another render
key|Give siblings stable identities when a list is reordered
useEffect|Synchronize a component with an external subscription after rendering
useRef|Retain a mutable value whose updates alone do not cause a render
useContext|Read the nearest matching context provider value
useReducer|Centralize state transitions by dispatching actions to a pure function
useMemo|Cache an expensive calculated value between renders while dependencies stay unchanged
useCallback|Cache a callback reference between renders using a hook designed for functions
React.memo|Wrap a component to skip parent-driven renders when its props compare equal

Node.js
node:fs|Read and write local files using the built-in filesystem module
node:path|Join file path components using platform-specific separators
node:http|Create a basic HTTP server using a core module
process.env|Read configuration from environment variables
package.json|Declare package metadata and named npm scripts
package-lock.json|Record npm dependency resolutions for repeatable installation
EventEmitter|Register listeners and emit named events synchronously
worker_threads|Run CPU-intensive JavaScript on a separate thread
stream.pipeline|Connect streams while propagating errors and handling backpressure
process.nextTick|Queue a callback in the Node-specific queue drained before returning to the event loop

Spring Boot
@SpringBootApplication|Combine application configuration with auto-configuration and component scanning
@RestController|Declare a web controller whose handler return values are written to the response body
@GetMapping|Map a web handler specifically to GET requests
@RequestBody|Deserialize the HTTP request body into a method argument
@PathVariable|Read an identifier from a placeholder in a URL path
@RequestParam|Bind a query parameter to a controller argument
@Bean|Declare that the result of a configuration method is managed by Spring
@Profile|Activate a component only for selected environment profiles
@Transactional|Declare a transaction boundary around a service operation
@RestControllerAdvice|Provide shared exception handling with response bodies across REST controllers

Operating Systems
Process|Represent a running program with its own virtual address space
Thread|Represent a schedulable execution path sharing its process memory
Scheduler|Select the next runnable task to receive CPU time
Context switch|Save one task's CPU state and restore another task's state
Page fault|Trap to the OS when a requested virtual page is not currently mapped for access
Mutex|Restrict entry to a critical section with an ownership-based lock
Counting semaphore|Limit concurrent users of a resource pool using permits
Deadlock|Describe tasks that each wait forever for resources held in a cycle
Starvation|Describe a runnable low-priority task indefinitely denied CPU time while others progress
Thrashing|Describe severe performance loss when the system spends most of its time paging

Computer Networks
DNS|Resolve a host name to an IP address
DHCP|Lease an IP address and network configuration to a new device
HTTP|Define web request methods and response status codes
TCP|Provide a reliable ordered byte stream between endpoints
UDP|Deliver independent datagrams without built-in ordering or retransmission
ARP|Resolve a local IPv4 next-hop address to a link-layer address
ICMP|Carry IP error reports and echo requests used by ping
NAT|Translate private addresses to public addresses at a gateway
BGP|Exchange reachability information between autonomous systems
OSPF|Compute routes inside an autonomous system using link-state advertisements

Git
git status|Show which working tree changes are staged or unstaged
git add|Stage selected file changes for the next commit
git commit|Create a local revision from the staged snapshot
git fetch|Download remote references and objects without integrating them into the current branch
git merge|Integrate another branch with the current branch without replaying local commits
git rebase|Replay a series of commits on a new base
git stash|Temporarily set aside uncommitted tracked changes
git revert|Create a new commit that reverses the effect of a previous commit
git cherry-pick|Apply the change introduced by one selected commit to another branch
git bisect|Use binary search across revisions to identify the commit that introduced a regression

Linux
pwd|Show the current working directory path
ls|List directory entries
cd|Change the working directory of the current shell
grep|Select lines matching a search pattern from input
find|Locate files recursively by name or modification time
chmod|Change file permission bits
df|Report used and available space on mounted filesystems
du|Estimate disk usage of a directory tree
tail -f|Continuously display lines appended to a log file
sort -u|Order input lines and remove duplicate lines in a single command

REST APIs
GET|Retrieve a representation without requesting a state change
POST|Submit data to a collection for server-assigned resource creation
DELETE|Request removal of a resource at its URI
PUT|Replace a complete resource at a known URI with an idempotent request
PATCH|Describe a partial update to an existing resource
201 Created|Report successful creation of a new resource
204 No Content|Report success without returning a response body
409 Conflict|Report a conflict with current resource state such as a duplicate unique name
If-Match|Require the current entity tag to match a supplied value before applying an update
Retry-After|Indicate how long a client should wait before retrying after rate limiting

Docker
Image|Provide a read-only packaged template for starting containers
Container|Represent a running or stopped instance of an image
Dockerfile|Define instructions for building an image
Registry|Store and distribute versioned images
Volume|Keep Docker-managed application data beyond a container lifecycle
Bind mount|Expose a particular host filesystem path inside a container
EXPOSE|Document an intended container port without publishing it on the host
HEALTHCHECK|Run a periodic command to determine whether an application responds correctly
Multi-stage build|Copy compiled artifacts from a builder stage into a smaller runtime image
.dockerignore|Exclude unnecessary files from the build context

Machine Learning
Classification|Predict a discrete category such as a document label
Regression|Predict a continuous quantity such as house price
Clustering|Group unlabeled records by similarity
Precision|Measure the fraction of predicted positives that are actually positive
Recall|Measure the fraction of actual positives detected by the model
F1 score|Compute the harmonic mean of precision and recall
Overfitting|Describe excellent training results with poor generalization to unseen examples
Data leakage|Describe training with information unavailable at prediction time
Stratified split|Preserve approximate class proportions across training and test subsets
Group split|Ensure all rows from the same student remain on one side of the evaluation split

Data Analysis
Mean|Compute the sum of all values divided by their count
Median|Select the middle value of an odd number of sorted observations
Mode|Identify the most frequently occurring value
Standard deviation|Measure dispersion around the mean in the original units
Interquartile range|Measure the spread between the 25th and 75th percentiles
Inner join|Keep matching keys from both tables and discard unmatched rows
Left join|Keep every row from the first table even without a match in the second
Pivot table|Summarize sales across two dimensions using row and column categories
Imputation|Replace missing observations with estimated values
Weighted average|Combine group means according to unequal group sizes

Excel
SUM|Add a range of numbers without conditions
AVERAGE|Calculate the arithmetic mean of a numeric range
MAX|Return the largest number in a range
COUNT|Count cells containing numbers
COUNTA|Count nonempty cells including text
COUNTIF|Count values matching one specified criterion
SUMIFS|Add amounts only for rows satisfying several criteria
IFERROR|Return an alternative result when a formula produces an error
XLOOKUP|Find a matching entry in one array and return a corresponding entry from another array
SUMPRODUCT|Multiply corresponding entries of arrays and sum the products without helper columns

Software Testing
Unit testing|Check the behavior of one isolated function
Integration testing|Check that two modules exchange data correctly through their interface
Acceptance testing|Have intended users verify that a system meets agreed business requirements
Regression testing|Check that existing functionality still works after a change
Smoke testing|Run a small set of critical checks before accepting a build for detailed testing
Boundary value analysis|Choose inputs just below and above an allowed limit as well as the limit itself
Equivalence partitioning|Divide inputs into classes expected to behave similarly and test a representative from each
Load testing|Measure response times under the expected number of concurrent users
Stress testing|Increase demand beyond expected capacity to identify the breaking point
Mutation testing|Introduce small deliberate changes in program logic to check whether the test suite catches them

Cyber Security Basics
Authentication|Verify the identity of a user signing in
Authorization|Determine whether a signed-in user may access a particular report
Backup|Keep a separate recoverable copy of important files
Least privilege|Grant a staff account only the permissions needed for its duties
Multi-factor authentication|Require a password and a separate possession factor at sign-in
Phishing|Identify a deceptive message that impersonates a trusted sender to obtain sensitive information
Encryption|Protect the confidentiality of stored data by making it unreadable without the appropriate key
Audit logging|Record who accessed a sensitive report and when for later review
Patch management|Track and apply vendor security updates across managed devices
Network segmentation|Divide a network into isolated zones with controlled communication between them

Android Development
Activity|Provide an entry point for a user-facing screen
Intent|Describe an action such as opening a map in another application
AndroidManifest.xml|Declare application components and requested permissions
RecyclerView|Display a long scrolling list by reusing item views
ViewModel|Keep screen data across configuration changes such as rotation
Room|Provide a database abstraction with compile-time SQL checking over SQLite
WorkManager|Schedule deferrable persistent work subject to constraints such as Wi-Fi availability
onPause|Receive the lifecycle callback when an activity loses its resumed state
onStop|Receive the lifecycle callback when an activity is no longer visible
SavedStateHandle|Keep small ViewModel state values that can be restored following system-initiated process recreation

Embedded Systems
GPIO|Use a general-purpose pin to read or drive a digital signal
ADC|Convert a sensor voltage to a digital reading
DAC|Convert a digital value to an analog output level
PWM|Control average LED power by changing the duty cycle of a digital waveform
UART|Exchange asynchronous serial data using transmit and receive lines without a shared clock
I2C|Address multiple devices over a shared two-wire clock and data bus
SPI|Transfer data over separate input and output lines with a clock and chip select
Watchdog timer|Reset a controller when software fails to send its periodic heartbeat
DMA|Transfer a block between a peripheral and memory without CPU instructions for every byte
Debouncing|Suppress repeated transitions caused by mechanical switch contacts settling

Power BI
Power Query|Clean and reshape source data before loading it into the model
Slicer|Let readers interactively choose filter values on a report canvas
Card|Highlight a single key number such as total revenue
Measure|Calculate a scalar dynamically in the current filter context
Calculated column|Store a DAX result for each row during refresh in an imported model
Star schema|Organize a central fact table around related dimension tables
Drillthrough|Navigate to a detailed report page filtered by the selected data point
Row-level security|Restrict which model rows each signed-in viewer may see
CALCULATE|Evaluate a DAX expression in a modified filter context
SUMX|Evaluate an expression for each row of a table and add the resulting numbers

Django
Model|Define database fields and relationships in a Python class
Template|Render HTML using variables and template tags
URL pattern|Map an incoming request path to a view
View|Receive an HTTP request and return an HTTP response for a matched route
makemigrations|Create migration files from changes to model definitions
migrate|Apply pending database migrations
ModelForm|Build form fields and validation from a model class
Middleware|Process requests or responses across many views through a shared layer
select_related|Fetch a foreign key relation in the same SQL query using a join
prefetch_related|Fetch a many-to-many relation in separate queries and combine results in Python

Teamwork
Active listening|Restate a teammate's concern to check understanding before responding
Role clarity|Specify who owns implementation and who reviews each deliverable
Shared goal|Agree on a single outcome that every team member is working toward
Peer review|Have a teammate inspect a change before it is merged
Pair programming|Work together at one workstation with a driver and navigator
Handoff|Transfer responsibility with current status and remaining work documented
Conflict mediation|Facilitate a neutral discussion between two teammates who disagree
Retrospective|Review a completed iteration and agree on process improvements for the next one
Psychological safety|Build a climate where people can admit mistakes without fear of humiliation
Dependency mapping|Identify which teams must complete their deliverables before others can proceed

Problem Solving
Problem definition|State the gap between current behavior and the required outcome
Decomposition|Break a complex task into smaller independently solvable parts
Brainstorming|Generate several possible solutions before judging them
Root cause analysis|Investigate why an issue keeps returning despite temporary fixes
Reproduction|Repeat the steps that reliably trigger an observed failure
Hypothesis testing|Design an experiment that could disprove a proposed explanation
Divide and conquer|Recursively solve smaller subproblems and combine their solutions
Backtracking|Undo a partial choice when it cannot lead to a valid solution
Dynamic programming|Store solutions to overlapping subproblems and reuse them in a recurrence
Sensitivity analysis|Vary an input assumption to measure how much the final decision changes

Time Management
Deadline|Identify the latest permissible finish time for a task
Time blocking|Reserve specific calendar periods for focused work
Prioritization|Rank tasks by relative importance before choosing what to do
Pomodoro technique|Alternate focused work intervals with short scheduled breaks
Task batching|Group similar tasks to reduce context switching
Buffer time|Reserve extra time for unpredictable delays
Eisenhower matrix|Classify work by both urgency and importance
Critical path|Identify the longest chain of dependent tasks controlling project finish time
Slack|Measure how long a task can slip without delaying the project finish
Backward planning|Start from the required delivery date and derive earlier milestones in reverse order

Leadership
Vision|Describe the future state a team aims to create
Delegation|Assign responsibility and appropriate authority for a task to another person
Recognition|Acknowledge a teammate's specific contribution publicly
Coaching|Help a teammate develop a skill through guided practice and feedback
Accountability|Accept responsibility for a decision and its consequences
Consensus building|Work toward a solution that all affected participants can support
Situational leadership|Adjust direction and support to a team member's experience with a task
Servant leadership|Prioritize removing obstacles and serving the development needs of the team
Succession planning|Prepare other people to take over critical leadership responsibilities
Stakeholder mapping|Classify interested parties by influence and interest before deciding how to involve them

Adaptability
Flexibility|Change a planned approach when priorities shift
Resilience|Recover productive routines after a major setback
Curiosity|Ask exploratory questions to understand an unfamiliar tool
Feedback seeking|Request specific observations on how to improve recent work
Cross-training|Learn a colleague's role so the team can cover an absence
Experimentation|Try a small reversible change to test a new idea
Contingency planning|Prepare an alternative course of action for a specified future disruption
Unlearning|Deliberately stop using an outdated habit when the underlying conditions change
Transfer of learning|Apply knowledge gained on one project to a different unfamiliar problem
Scenario planning|Explore several plausible futures before committing to a strategy

Critical Thinking
Fact|Identify a statement verifiable by direct observation or records
Opinion|Recognize a personal preference rather than an objective measurement
Assumption|Identify an unstated premise on which an argument depends
Counterexample|Disprove a universal claim by finding a single contradictory case
Confirmation bias|Notice the tendency to seek only evidence that supports an existing belief
False dilemma|Recognize when a speaker presents only two options despite other possibilities
Straw man|Recognize a distorted version of an argument presented to make it easier to attack
Confounding|Explain how a third factor could influence both an observed predictor and outcome
Survivorship bias|Recognize the error of studying only successful applicants while overlooking those who failed
Circular reasoning|Identify an argument whose supporting premise already assumes the conclusion

Presentation Skills
Opening hook|Capture attention with a relevant question at the start
Agenda|Preview the order of topics before introducing the details
Eye contact|Maintain a visual connection with different sections of the audience
Signposting|Use verbal transitions to show the audience where they are in the talk
Pacing|Adjust speaking speed to help the audience absorb complex material
Visual hierarchy|Use size and contrast to direct attention to the most important element
Rehearsal|Practice the entire presentation aloud before the event to check timing
Audience analysis|Assess listeners' prior knowledge before choosing how technical the talk should be
Progressive disclosure|Reveal parts of a complex diagram in stages to limit cognitive overload
Call to action|Finish by stating exactly what the audience should do next

Communication
Paraphrasing|Restate a message in your own words to check understanding
Clarifying question|Ask which deadline the speaker means when two dates are mentioned
Nonverbal cue|Convey attention by nodding while another person speaks
Open-ended question|Invite an explanation that cannot be answered with only yes or no
Closed question|Request confirmation with a simple yes or no
Constructive feedback|Describe an observed behavior and suggest a concrete improvement
Empathy|Acknowledge how a colleague feels about a difficult situation
Assertiveness|Express a boundary directly while respecting the other person's needs
STAR method|Structure an interview answer around situation, task, action and result
Closed-loop communication|Have the receiver repeat an instruction and the sender verify its accuracy`;
export const catalogQuestions=Object.fromEntries(topics.split('\n\n').map(block=>{
  const [skill,...rows]=block.split('\n');
  const terms=rows.map(row=>row.split('|'));
  return [skill,terms.map(([answer,description],i)=>({
    prompt:skill+' - Which option best matches this task or description? '+description+'.',
    answer,why:answer+' fits this description: '+description[0].toLowerCase()+description.slice(1)+'.',
    others:terms.filter((_,j)=>i!==j).map(([label])=>label)
  }))];
}));
