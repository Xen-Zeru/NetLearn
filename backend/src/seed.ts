/**
 * Seeds the NetLearn database with the first ADMIN account, demo users,
 * networking topics + lessons, achievements and practice quizzes.
 *
 * Run with: npm run seed   (from the backend folder)
 *
 * Admin credentials come from ADMIN_EMAIL / ADMIN_PASSWORD env vars,
 * falling back to admin@netlearn.io / Admin123!
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import { User } from './models/User';
import { Topic } from './models/Topic';
import { Lesson } from './models/Lesson';
import { Quiz } from './models/Quiz';
import { Achievement } from './models/Achievement';
import { calculateLevel } from './services/xpService';

function content(...sections: string[]): string {
  return sections.join('\n\n');
}

interface SeedUser {
  username: string;
  email: string;
  password: string;
  role: 'USER' | 'ADMIN';
  xp: number;
}

const USERS: SeedUser[] = [
  { username: 'admin', email: 'admin@netlearn.io', password: 'Admin123!', role: 'ADMIN', xp: 0 },
  { username: 'alex', email: 'alex@example.com', password: 'Demo123!', role: 'USER', xp: 1450 },
  { username: 'sarah', email: 'sarah@example.com', password: 'Demo123!', role: 'USER', xp: 1120 },
  { username: 'mike', email: 'mike@example.com', password: 'Demo123!', role: 'USER', xp: 890 },
  { username: 'emma', email: 'emma@example.com', password: 'Demo123!', role: 'USER', xp: 640 },
  { username: 'john', email: 'john@example.com', password: 'Demo123!', role: 'USER', xp: 430 },
  { username: 'lisa', email: 'lisa@example.com', password: 'Demo123!', role: 'USER', xp: 250 },
  { username: 'tom', email: 'tom@example.com', password: 'Demo123!', role: 'USER', xp: 120 },
  { username: 'anna', email: 'anna@example.com', password: 'Demo123!', role: 'USER', xp: 60 },
];

interface SeedLesson {
  title: string;
  slug: string;
  description: string;
  estimatedMinutes: number;
  xpReward: number;
  content: string;
}

interface SeedTopic {
  title: string;
  slug: string;
  description: string;
  icon: string;
  order: number;
  lessons: SeedLesson[];
}

const TOPICS: SeedTopic[] = [
  {
    title: 'Networking Fundamentals',
    slug: 'networking-fundamentals',
    description:
      'Start here: what a computer network is, the devices that build one, and the basic vocabulary every network engineer needs.',
    icon: 'Network',
    order: 1,
    lessons: [
      {
        title: 'What Is a Computer Network?',
        slug: 'fundamentals-what-is-a-network',
        description: 'Networks, nodes, links and the reasons we connect devices together.',
        estimatedMinutes: 8,
        xpReward: 50,
        content: content(
          'A computer network is a set of devices (nodes) connected by communication links that exchange data. Nodes can be computers, servers, phones, printers, routers or switches. The links can be copper cable, fiber optic strands or radio waves.',
          '## Why networks exist',
          'Networks exist to share. They share files, printers, applications and, most importantly, information. A network turns isolated machines into a coordinated system: one server can serve thousands of clients, and one internet connection can be shared by an entire office.',
          '## Common network types by scale',
          'PAN (Personal Area Network) covers a few meters, like Bluetooth earbuds. LAN (Local Area Network) covers a home, floor or building. MAN (Metropolitan Area Network) covers a city. WAN (Wide Area Network) connects sites across countries - the internet is the largest WAN in existence.',
          '## Key vocabulary',
          'A host is any device with an IP address. A link is the physical or logical connection between nodes. Bandwidth is the capacity of a link, measured in bits per second. Latency is the delay data experiences while crossing the network. Keeping these four terms straight will make every later lesson easier.'
        ),
      },
      {
        title: 'Network Devices Explained',
        slug: 'fundamentals-network-devices',
        description: 'Hubs, switches, routers, firewalls and access points - what each device actually does.',
        estimatedMinutes: 10,
        xpReward: 50,
        content: content(
          'Every network is built from a small set of devices, each operating at a different layer of the network stack. Knowing which device does which job is the foundation of network troubleshooting.',
          '## Hub and switch',
          'A hub is a legacy device that repeats every bit it receives to every port - it is dumb, slow and insecure. A switch is its modern replacement: it learns which MAC address lives on which port and forwards frames only where they need to go. Switches operate at Layer 2 and are the workhorse of every LAN.',
          '## Router',
          'A router connects different networks together and forwards packets between them based on IP addresses. Your home router connects your private LAN to the internet WAN. Routers operate at Layer 3 and are the devices that make internetworking possible.',
          '## Firewall and access point',
          'A firewall filters traffic based on rules - allowing or blocking connections between zones. A wireless access point (AP) bridges wireless clients onto the wired LAN. In a home network all of these roles - switch, router, firewall and access point - are combined into one plastic box, while enterprise networks keep them separate for performance and security.'
        ),
      },
      {
        title: 'Bandwidth, Throughput and Latency',
        slug: 'fundamentals-bandwidth-throughput-latency',
        description: 'The three numbers that describe how fast a network really is.',
        estimatedMinutes: 9,
        xpReward: 50,
        content: content(
          'When people say "the network is slow" they are usually mixing up three different measurements: bandwidth, throughput and latency. A good engineer knows the difference instantly.',
          '## Bandwidth',
          'Bandwidth is the theoretical capacity of a link - how many bits per second it could carry in perfect conditions. A gigabit Ethernet link has a bandwidth of 1,000,000,000 bits per second, whether or not anything is using it.',
          '## Throughput',
          'Throughput is what you actually get. It is always lower than bandwidth because of protocol overhead, retransmissions, shared usage and equipment limitations. A file copying at 90 MB/s over gigabit Ethernet is achieving roughly 720 Mbps of real throughput - about 72 percent of the link capacity, which is excellent.',
          '## Latency',
          'Latency is delay - the time a packet takes to travel from source to destination, usually measured in milliseconds. It is dominated by distance (light can only travel so fast), queuing on busy routers and processing time. High bandwidth does not fix high latency: a satellite link can have huge capacity but still take 600 ms per round trip.',
          'The practical rule: bandwidth determines how much you can transfer, latency determines how responsive the connection feels.'
        ),
      },
    ],
  },
  {
    title: 'OSI Model',
    slug: 'osi-model',
    description:
      'The seven-layer reference model that organizes how data moves from an application on one machine to an application on another.',
    icon: 'Layers',
    order: 2,
    lessons: [
      {
        title: 'The Seven Layers',
        slug: 'osi-seven-layers',
        description: 'Physical, Data Link, Network, Transport, Session, Presentation and Application - one by one.',
        estimatedMinutes: 12,
        xpReward: 60,
        content: content(
          'The OSI (Open Systems Interconnection) model divides network communication into seven layers. Each layer provides services to the layer above it and consumes services from the layer below. It is a teaching and troubleshooting model - real networks use the TCP/IP stack - but the vocabulary is used everywhere.',
          '## Layer 1 - Physical',
          'Cables, connectors, radio waves, voltage levels and bit timing. The physical layer moves raw bits across a medium. Problems here are unplugged cables and damaged fiber.',
          '## Layer 2 - Data Link',
          'Organizes bits into frames and delivers them between directly connected devices. MAC addresses, Ethernet and switches live here.',
          '## Layer 3 - Network',
          'Provides logical addressing and routing between different networks. IP addresses, packets and routers live here.',
          '## Layer 4 - Transport',
          'Provides end-to-end delivery between processes using port numbers. TCP and UDP live here, along with segmentation, flow control and retransmission.',
          '## Layers 5-7',
          'The Session layer manages dialogue between applications, the Presentation layer handles data formats, encryption and compression, and the Application layer is the protocol the user actually speaks - HTTP, DNS, SMTP, SSH. In practice the TCP/IP model collapses these into a single Application layer.'
        ),
      },
      {
        title: 'Encapsulation and Data Flow',
        slug: 'osi-encapsulation',
        description: 'How data gains headers on the way down and loses them on the way up.',
        estimatedMinutes: 10,
        xpReward: 60,
        content: content(
          'When you send a web request, your data travels down the stack on the sender, across the network, and up the stack on the receiver. At every layer, a header is added in a process called encapsulation.',
          '## Down the stack',
          'The application produces data. The transport layer wraps it in a segment, adding source and destination ports plus TCP sequencing information. The network layer wraps the segment in a packet, adding source and destination IP addresses. The data link layer wraps the packet in a frame, adding source and destination MAC addresses and a checksum. The physical layer converts the frame into bits on the wire.',
          '## Across the network',
          'Every switch examines and rewrites the frame header (Layer 2 hop), while every router strips the frame, makes a Layer 3 routing decision, and re-encapsulates the packet into a brand-new frame for the next link. IP addresses stay the same end to end; MAC addresses change on every hop.',
          '## Up the stack',
          'The receiver reverses the process - decapsulation - removing each header and passing the payload upward until the application receives exactly the bytes that were sent. The mnemonic for the layers from bottom to top: "Please Do Not Throw Sausage Pizza Away".'
        ),
      },
    ],
  },
  {
    title: 'TCP/IP',
    slug: 'tcp-ip',
    description:
      'TCP and UDP - the transport protocols that carry virtually all internet traffic, and how TCP delivers reliability.',
    icon: 'GitBranch',
    order: 3,
    lessons: [
      {
        title: 'TCP vs UDP',
        slug: 'tcpip-tcp-vs-udp',
        description: 'Reliability vs speed: when to use each transport protocol.',
        estimatedMinutes: 10,
        xpReward: 50,
        content: content(
          'The two transport protocols of the internet make a classic trade-off: TCP guarantees delivery, UDP guarantees speed. Choosing between them shapes how every application behaves.',
          '## TCP - Transmission Control Protocol',
          'TCP is connection-oriented and reliable. Before any data flows, the two endpoints perform a three-way handshake (SYN, SYN-ACK, ACK) to establish a session and agree on starting sequence numbers. TCP then numbers every byte, acknowledges what arrives, retransmits what does not, and applies flow control so a fast sender cannot drown a slow receiver.',
          '## UDP - User Datagram Protocol',
          'UDP is connectionless and fire-and-forget. There is no handshake, no acknowledgment and no retransmission - just a tiny 8-byte header with ports and a checksum. What it lacks in reliability it gains in low overhead and latency.',
          '## Choosing between them',
          'Web browsing, email and file transfer use TCP because a missing byte is a broken page or a corrupted file. Live video, voice, gaming and DNS queries use UDP because a late packet is worse than a lost one - retransmitting a voice sample from two seconds ago is pointless. QUIC, the modern foundation of HTTP/3, rebuilds reliability on top of UDP to get the best of both worlds.'
        ),
      },
      {
        title: 'The TCP Handshake and Teardown',
        slug: 'tcpip-handshake',
        description: 'SYN, SYN-ACK, ACK, FIN and RST - the flags that manage a TCP session.',
        estimatedMinutes: 8,
        xpReward: 50,
        content: content(
          'Every TCP connection starts and ends with a formal negotiation. Understanding these flag exchanges is essential for reading packet captures and troubleshooting connectivity.',
          '## Three-way handshake',
          'The client sends a packet with the SYN flag set and a random sequence number. The server replies with SYN and ACK set, acknowledging the client sequence and offering its own. The client completes the handshake with an ACK. From this moment both sides know each other sequence numbers and the connection is ESTABLISHED.',
          '## Graceful teardown',
          'Either side can initiate shutdown by sending a FIN. The other side ACKs it, finishes sending its own data, then sends its own FIN, which the first side ACKs. This four-step exchange (FIN, ACK, FIN, ACK) lets both sides finish cleanly - the connection passes through TIME_WAIT so late duplicate packets can die off.',
          '## Reset',
          'A RST flag aborts a connection immediately with no ceremony. You will see RST when connecting to a closed port, when a firewall rejects traffic, or when an application crashes. In a packet capture, "SYN with no reply" means filtered or dead, while "SYN then RST" means the host is alive but the port is closed - a distinction port scanners rely on.'
        ),
      },
    ],
  },
  {
    title: 'IP Addressing',
    slug: 'ip-addressing',
    description:
      'IPv4 and IPv6 address structure, address classes, public vs private space and DHCP.',
    icon: 'MapPin',
    order: 4,
    lessons: [
      {
        title: 'IPv4 Address Structure',
        slug: 'ip-addressing-ipv4-structure',
        description: 'Octets, binary, network vs host portions and special addresses.',
        estimatedMinutes: 11,
        xpReward: 60,
        content: content(
          'An IPv4 address is a 32-bit number written as four decimal octets, like 192.168.1.10. Every address contains two parts: a network portion that identifies which network the device is on, and a host portion that identifies the device within that network.',
          '## Binary thinking',
          'Each octet is 8 bits, ranging 0-255. The subnet mask separates the network from the host: with mask 255.255.255.0 the first three octets are network and the last is host. Converting to binary makes this obvious - the mask is a run of 1s (network) followed by 0s (host).',
          '## Special addresses you must know',
          '10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16 are private ranges - free to use internally, never routed on the public internet. 127.0.0.1 is the loopback, meaning "this machine". 169.254.0.0/16 is link-local, appearing when DHCP fails. An address ending in .0 is the network identifier and .255 (with a /24 mask) is the broadcast address - neither can be assigned to a host.',
          '## Public vs private',
          'Public addresses are globally unique and leased from internet registries. Because there are only about 4.3 billion IPv4 addresses, private networks use NAT (Network Address Translation) to share one public address among many devices - which is why your laptop and phone can both have 192.168.1.x addresses at the same time.'
        ),
      },
      {
        title: 'IPv6 and DHCP',
        slug: 'ip-addressing-ipv6-dhcp',
        description: 'The 128-bit successor to IPv4, and how devices get addresses automatically.',
        estimatedMinutes: 9,
        xpReward: 60,
        content: content(
          'IPv4 exhausted its public pool, so IPv6 was designed with a vastly larger address space and built-in improvements.',
          '## IPv6 basics',
          'An IPv6 address is 128 bits, written as eight groups of four hex digits separated by colons, like 2001:0db8:85a3:0000:0000:8a2e:0370:7334. Leading zeros in a group can be dropped and one run of all-zero groups can be replaced with a double colon: 2001:db8:85a3::8a2e:370:7334. The first 64 bits typically identify the network (subnet prefix) and the last 64 bits the interface. There is no broadcast in IPv6 - multicast and anycast replace it.',
          '## How devices get addresses',
          'Static addressing means an administrator types the IP, mask, gateway and DNS into each device - predictable but unmanageable at scale. DHCP automates it: a new client broadcasts a DISCOVER, a server offers a lease, the client requests it and the server acknowledges. The DORA exchange (Discover, Offer, Request, Acknowledge) hands out an address plus default gateway and DNS servers for a lease period.',
          'IPv6 can also self-configure: SLAAC lets a device build its own address from the router advertisement plus its interface identifier, no server required.'
        ),
      },
    ],
  },
  {
    title: 'Subnetting',
    slug: 'subnetting',
    description:
      'CIDR notation, calculating subnets, hosts per network and the skill every networking interview tests.',
    icon: 'Scissors',
    order: 5,
    lessons: [
      {
        title: 'CIDR and the Subnet Mask',
        slug: 'subnetting-cidr-basics',
        description: 'Slash notation, how many hosts fit in a subnet, and the magic of powers of two.',
        estimatedMinutes: 12,
        xpReward: 70,
        content: content(
          'Subnetting divides one network into smaller pieces. It is written in CIDR notation: 192.168.1.0/24 means the first 24 bits are the network portion, leaving 8 bits for hosts.',
          '## The only formula you need',
          'Hosts per subnet = 2^host_bits - 2. The minus 2 removes the network address and the broadcast address. So /24 gives 2^8 - 2 = 254 hosts, /25 gives 126, /26 gives 62, /30 gives 2 (perfect for point-to-point links) and /32 is a single address.',
          '## Reading a subnet',
          'Take 10.0.0.0/16: 16 host bits, so 65,534 usable hosts, and the range runs from 10.0.0.1 to 10.0.255.254 with broadcast 10.0.255.255. Take 172.16.4.0/22: host bits are 32-22=10, so 1,022 hosts; the block size for the third octet is 256-252=4, so the subnet covers 172.16.4.0 through 172.16.7.255.',
          '## Block sizes',
          'For any octet the block size is 256 minus the mask value in that octet. Mask 255.255.255.240 is /28; 256-240 = 16, so subnets start at .0, .16, .32, .48... Memorize the masks 128, 192, 224, 240, 248, 252, 254, 255 and subnetting becomes arithmetic instead of mystery.'
        ),
      },
      {
        title: 'Designing Subnets',
        slug: 'subnetting-design',
        description: 'Splitting a network to fit departments, VLSM and route summarization.',
        estimatedMinutes: 12,
        xpReward: 70,
        content: content(
          'Real subnet design means allocating the smallest subnet that fits each requirement, which conserves address space and keeps routing tables small. This technique is called VLSM - Variable Length Subnet Masking.',
          '## A worked example',
          'Given 192.168.10.0/24, allocate: Sales needs 100 hosts, Engineering needs 50, a point-to-point WAN link needs 2. Start with the largest: a /25 (128 addresses, 126 usable) covers Sales: 192.168.10.0/25. Engineering takes the next block, a /26 (62 usable): 192.168.10.128/26. The WAN link takes a /30 from what remains: 192.168.10.192/30.',
          '## Rules that keep things clean',
          'Allocate on natural block-size boundaries - a /25 must start at .0 or .128, a /26 at .0, .64, .128 or .192. Leave room to grow: if Sales may double, give it the /25 even if it only uses 100 addresses today. Document every allocation; overlapping subnets are among the hardest faults to diagnose.',
          '## Route summarization',
          'The payoff: contiguous subnets can be advertised as one route. 192.168.10.0/25 and 192.168.10.128/26 do not summarize perfectly, but 16 contiguous /24 networks can be advertised as a single /20. Good address plans summarize; ad-hoc plans do not.'
        ),
      },
    ],
  },
  {
    title: 'Routing',
    slug: 'routing',
    description:
      'Routing tables, static vs dynamic routes, distance-vector and link-state protocols, and NAT.',
    icon: 'Route',
    order: 6,
    lessons: [
      {
        title: 'How Routers Decide',
        slug: 'routing-tables-and-decisions',
        description: 'Longest prefix match, the default gateway and administrative distance.',
        estimatedMinutes: 10,
        xpReward: 60,
        content: content(
          'A router forwards packets by consulting its routing table - a list of destination networks, each paired with a next hop and an exit interface. The decision rule is longest prefix match: when several routes match a destination, the most specific one (highest CIDR prefix) wins.',
          '## An example table',
          'With routes 10.0.0.0/8 via Router A, 10.1.0.0/16 via Router B and 0.0.0.0/0 via Router C, a packet for 10.1.2.3 matches all three - and goes to Router B, because /16 is longer than /8, which beats the /0 default route. The default route is simply the least specific match, the route of last resort.',
          '## How routes get there',
          'Directly connected networks are known automatically from interface configuration. Static routes are typed by an administrator - simple and predictable, ideal for small or stable topologies, but they do not react to failures. Dynamic routes are learned by routing protocols that share information between routers and recalculate automatically when links change.',
          '## Administrative distance',
          'When two different protocols both offer a route, the router compares administrative distance - a trust rating per protocol (connected 0, static 1, OSPF 110, RIP 120). Lower wins. This is how a router prefers a static route over a learned one, and how failover from primary to backup ISP is configured.'
        ),
      },
      {
        title: 'Dynamic Protocols and NAT',
        slug: 'routing-protocols-nat',
        description: 'RIP, OSPF and the NAT that lets private networks share public addresses.',
        estimatedMinutes: 11,
        xpReward: 60,
        content: content(
          'Dynamic routing protocols fall into two families, and NAT quietly makes the whole private internet possible.',
          '## Distance vector vs link state',
          'Distance-vector protocols (RIP, and EIGRP in its classic form) share a simple message: "I can reach network X at cost Y." Each router trusts its neighbors and passes on what it heard - simple, but slow to converge and prone to loops in large networks. Link-state protocols (OSPF, IS-IS) flood the full topology across the area, letting every router build the same map and independently run Dijkstra shortest-path-first. OSPF converges fast and scales well; RIP maxes out at 15 hops.',
          '## NAT',
          'Network Address Translation rewrites addresses as traffic crosses a boundary. PAT (Port Address Translation, what home routers do) maps many private addresses to one public IP by also translating ports, keeping a state table so replies find their way back. Static NAT maps one private address to one public address permanently - used to expose an internal server.',
          'NAT breaks true end-to-end connectivity, which is why inbound connections need port forwarding and why peer-to-peer applications implement hole punching. IPv6 removes the need for NAT entirely.'
        ),
      },
    ],
  },
  {
    title: 'Switching',
    slug: 'switching',
    description:
      'How Layer 2 switches learn MAC addresses, build forwarding tables and handle loops with STP.',
    icon: 'Cpu',
    order: 7,
    lessons: [
      {
        title: 'MAC Learning and Frame Forwarding',
        slug: 'switching-mac-learning',
        description: 'The CAM table, unknown unicast flooding and frame structure.',
        estimatedMinutes: 9,
        xpReward: 60,
        content: content(
          'A switch has one job: receive frames on one port and forward them out the right port. It does this with a MAC address table (CAM table) that it builds entirely by observation.',
          '## Learning',
          'When a frame arrives, the switch records the source MAC address and the port it came from. If the destination MAC is already in the table, the frame is forwarded out exactly one port. If the destination is unknown - or is broadcast or multicast - the switch floods the frame out every other port. Replies then teach the switch the return path, and flooding stops.',
          '## A MAC address in 60 seconds',
          'A MAC address is 48 bits, written as six hex pairs like 00:1A:2B:3C:4D:5E. The first half is the manufacturer OUI, the second half a device serial. The address is burned into the NIC. The table entries age out after a period of inactivity (often 300 seconds), so a device that moves ports is re-learned automatically.',
          '## Broadcast domains',
          'Every port on a switch shares one broadcast domain - an ARP broadcast reaches everyone. A router (or a VLAN, coming next) is what contains it. Collisions, by contrast, died long ago: modern switched Ethernet is full duplex with one device per port, so collision detection is a legacy concern.'
        ),
      },
      {
        title: 'Loops, STP and VLANs',
        slug: 'switching-stp-vlans',
        description: 'Why redundant switch links melt networks without STP, and how VLANs segment traffic.',
        estimatedMinutes: 11,
        xpReward: 60,
        content: content(
          'Two technologies define real-world switching: Spanning Tree Protocol, which prevents disasters, and VLANs, which segment traffic.',
          '## The broadcast storm problem',
          'Connect two switches with two cables for redundancy and Ethernet frames loop forever: each switch floods every frame out both links, each copy is flooded again, and the link saturates in milliseconds. Ethernet has no TTL, so nothing stops the loop. STP (Spanning Tree Protocol) solves it by having switches elect a root bridge and logically block redundant links, keeping one loop-free path while the blocked links wake up if the active path fails.',
          '## VLANs',
          'A VLAN slices one physical switch into multiple logical switches. Ports assigned to VLAN 10 cannot talk to VLAN 20 without a router. This contains broadcast traffic and enforces security boundaries - guest devices, VoIP phones and servers can share the same hardware yet remain isolated.',
          '## Trunks',
          'Carrying several VLANs over one uplink requires tagging: the 802.1Q standard inserts a 4-byte tag into the Ethernet frame carrying the VLAN ID. Access ports strip tags (end devices never see them); trunk ports keep them. The native VLAN on a trunk is the one untagged VLAN, and mismatches there are a classic misconfiguration.'
        ),
      },
    ],
  },
  {
    title: 'VLAN',
    slug: 'vlan',
    description:
      'Virtual LANs in depth: configuration concepts, inter-VLAN routing with router-on-a-stick, and trunking.',
    icon: 'Split',
    order: 8,
    lessons: [
      {
        title: 'VLAN Concepts and Trunking',
        slug: 'vlan-concepts-trunking',
        description: 'Access ports vs trunk ports, 802.1Q tags and the native VLAN.',
        estimatedMinutes: 10,
        xpReward: 60,
        content: content(
          'A VLAN is a broadcast domain defined in software rather than by physical cabling. Devices in the same VLAN behave as if connected to their own private switch, regardless of which physical switch they plug into.',
          '## Port roles',
          'An access port belongs to exactly one VLAN and connects to an end device; frames pass untagged. A trunk port connects switch to switch (or switch to router) and carries many VLANs simultaneously, prepending an 802.1Q tag to every frame so the receiving side knows which VLAN it belongs to.',
          '## The native VLAN',
          'On an 802.1Q trunk, one VLAN is designated native and travels untagged. Both ends must agree - a native VLAN mismatch silently bridges two unrelated VLANs together and is a famous source of strange, intermittent problems.',
          '## Why organizations VLAN',
          'Segment by function (users, servers, VoIP, printers, guests), by security level, or simply to keep broadcast domains small enough to stay healthy. A common guideline is one VLAN per department or per /24 subnet. VLAN 1 is the factory default on Cisco gear and should be left empty - management traffic belongs in a dedicated VLAN.'
        ),
      },
      {
        title: 'Inter-VLAN Routing',
        slug: 'vlan-inter-vlan-routing',
        description: 'Router-on-a-stick, subinterfaces and Layer 3 switches.',
        estimatedMinutes: 10,
        xpReward: 60,
        content: content(
          'VLANs isolate traffic, but sooner or later VLAN 10 must reach VLAN 20. That requires a Layer 3 device - a router or a Layer 3 switch.',
          '## Router-on-a-stick',
          'The classic design: one physical router interface connects to a switch trunk port, and the router splits it into logical subinterfaces - one per VLAN, each with the IP address of that VLAN default gateway. Traffic between VLANs rides up the trunk, gets routed, and comes back down. It is cheap and works everywhere, but all inter-VLAN traffic shares one link.',
          '## Layer 3 switches',
          'A multilayer switch routes in hardware between SVIs (Switched Virtual Interfaces) - one virtual interface per VLAN holding the gateway IP. There is no external router and no bottleneck, which is why every enterprise campus uses this design.',
          '## The gateway rule',
          'Whatever the method, every host needs its default gateway set to its own VLAN interface address. A host in VLAN 10 with a gateway pointing at VLAN 20 will send every off-subnet packet into the wrong broadcast domain - one of the most common beginner faults, and the first thing to check when "some devices work and some do not".'
        ),
      },
    ],
  },
  {
    title: 'Wireless Networking',
    slug: 'wireless-networking',
    description:
      'Wi-Fi standards, 2.4 GHz vs 5 GHz, SSIDs, channels and how wireless clients associate to a network.',
    icon: 'Wifi',
    order: 9,
    lessons: [
      {
        title: 'Wi-Fi Standards and Frequencies',
        slug: 'wireless-standards-frequencies',
        description: '802.11 evolution, 2.4 vs 5 vs 6 GHz and channel planning.',
        estimatedMinutes: 10,
        xpReward: 50,
        content: content(
          'Wireless LANs are defined by the IEEE 802.11 family. Each generation multiplied speed while keeping backward compatibility.',
          '## The generations',
          '802.11b/g (2.4 GHz) started the Wi-Fi era at 11-54 Mbps. 802.11n (Wi-Fi 4) introduced MIMO multiple antennas on both bands. 802.11ac (Wi-Fi 5) went 5 GHz only with wider channels. 802.11ax (Wi-Fi 6) added OFDMA, letting one transmission serve many devices at once - built for the crowded modern home. Wi-Fi 6E opened the clean 6 GHz band.',
          '## 2.4 GHz vs 5 GHz',
          '2.4 GHz travels farther and penetrates walls better, but has only three non-overlapping channels (1, 6 and 11) and is polluted by microwaves, Bluetooth and neighbors. 5 GHz offers many more channels and far higher throughput at shorter range. Practical rule: 2.4 GHz for coverage and smart-home devices, 5 GHz for speed.',
          '## Channel planning',
          'In 2.4 GHz, neighboring access points must use non-overlapping channels - a deployment typically alternates 1, 6, 11. In 5 GHz, DFS channels are shared with radar and the AP must vacate when radar is detected. Overlapping same-channel APs are less harmful than adjacent-channel interference, which is why proper surveys beat guesswork.'
        ),
      },
      {
        title: 'Association and Wireless Security',
        slug: 'wireless-association-security',
        description: 'Beacons, probes, WPA2/WPA3 and why open networks are a trap.',
        estimatedMinutes: 9,
        xpReward: 50,
        content: content(
          'Joining a wireless network is a small negotiation, and securing it has evolved through several broken generations.',
          '## How a client joins',
          'Access points broadcast beacon frames about ten times per second, advertising the SSID and capabilities. A client can passively listen for beacons or actively send probe requests asking "is this SSID here?". Authentication and association frames follow, then DHCP gives the client an address. Roaming between APs with the same SSID re-associates the client, ideally without dropping the session.',
          '## The security generations',
          'WEP is broken beyond repair - crackable in minutes, never use it. WPA fixed the worst of it, WPA2 (802.11i) brought AES-CCMP and stood for nearly two decades, and WPA3 adds SAE handshakes that resist offline password guessing plus forward secrecy. WPA2-Personal shares one passphrase among users; WPA2-Enterprise authenticates each user individually against a RADIUS server - the standard for businesses.',
          '## Practical rules',
          'Never run open networks for anything sensitive - the traffic can be read by anyone in range. Use WPA2 or WPA3 with a strong passphrase, disable WPS (its PIN scheme is weak), and keep guest devices on an isolated guest SSID that cannot reach the internal LAN.'
        ),
      },
    ],
  },
  {
    title: 'Network Security',
    slug: 'network-security',
    description:
      'Firewalls, ACLs, VPNs, common attacks and the defense practices that keep networks safe.',
    icon: 'ShieldCheck',
    order: 10,
    lessons: [
      {
        title: 'Firewalls and ACLs',
        slug: 'security-firewalls-acls',
        description: 'Stateful inspection, zone design and access control lists.',
        estimatedMinutes: 10,
        xpReward: 60,
        content: content(
          'A firewall enforces policy about what traffic may pass between network zones. Its core idea is simple - compare each packet or connection against rules and allow or deny - but the details matter.',
          '## Stateful vs stateless',
          'A stateless filter (a router ACL) examines each packet in isolation against rules ordered top to bottom, first match wins. A stateful firewall tracks connections: when internal host 192.168.1.5 requests a web page, the reply from the web server is allowed automatically because it belongs to an established outbound session. That connection table is what makes stateful firewalls both safer and easier to configure.',
          '## ACL craft',
          'ACLs match on source/destination addresses, ports and protocols. Two rules dominate: there is an implicit deny at the end of every list - anything not explicitly permitted is dropped - and order matters, since the first matching rule wins. Write specific rules before general ones, and place standard ACLs close to the destination to avoid over-blocking.',
          '## Zone design',
          'Segment the network into zones with different trust levels - internet, DMZ, internal LANs, management - and allow only the traffic each zone genuinely needs. A DMZ holds public-facing servers so a compromise there cannot directly reach internal machines.'
        ),
      },
      {
        title: 'Common Attacks and Defenses',
        slug: 'security-attacks-defenses',
        description: 'DoS, MITM, spoofing, phishing and the layered defenses against them.',
        estimatedMinutes: 11,
        xpReward: 60,
        content: content(
          'Network attacks follow recognizable patterns, and each has a standard defense. Recognizing the pattern is half of security work.',
          '## Availability attacks',
          'Denial of Service floods a target with traffic to exhaust bandwidth or connection state; Distributed DoS uses botnets to scale the flood. Defenses are upstream filtering, rate limiting, CDNs and anti-DDoS services - you cannot defend what reaches your pipe, so mitigation happens near the source.',
          '## Interception attacks',
          'A Man-in-the-Middle attacker positions themselves between two parties - through ARP spoofing on a LAN, a rogue access point, or DNS poisoning. Defenses: ARP inspection and DHCP snooping on switches, DNSSEC or trusted resolvers, TLS everywhere so interception yields only ciphertext, and certificate validation that never skips warnings.',
          '## Deception attacks',
          'IP spoofing forges source addresses (defense: ingress filtering, uRPF). Phishing tricks users instead of machines (defense: training plus email authentication - SPF, DKIM, DMARC). Password attacks brute-force logins (defense: rate limiting, MFA, strong hashing).',
          '## The layered answer',
          'No single control is sufficient. Defense in depth stacks them: segmentation limits lateral movement, least privilege limits damage, patching closes known holes, monitoring detects what slips through, and backups make ransomware a nuisance instead of a catastrophe.'
        ),
      },
    ],
  },
  {
    title: 'Cisco Networking',
    slug: 'cisco-networking',
    description:
      'Hands-on Cisco IOS: navigation modes, essential show commands and basic switch and router configuration.',
    icon: 'Terminal',
    order: 11,
    lessons: [
      {
        title: 'IOS Basics and Show Commands',
        slug: 'cisco-ios-basics',
        description: 'User EXEC, privileged EXEC and configuration modes, plus the commands you will type every day.',
        estimatedMinutes: 10,
        xpReward: 60,
        content: content(
          'Cisco devices run IOS (Internetwork Operating System), navigated through a hierarchy of modes. Everything you do starts with knowing which mode you are in - the prompt tells you.',
          '## The mode ladder',
          'User EXEC (Router>) is view-only. Type enable to reach Privileged EXEC (Router#), where show and debug commands live. Type configure terminal to reach Global Configuration (Router(config)#), where changes are made. Interface mode (Router(config-if)#) configures a single interface. Type exit to drop one level, or Ctrl+Z / end to jump straight back to Privileged EXEC.',
          '## The everyday show commands',
          'show ip interface brief lists every interface with its IP and status - the first command for any connectivity problem. show running-config displays the active configuration. show ip route shows the routing table. show mac address-table shows what the switch learned. show version identifies the model, IOS version and uptime.',
          '## Saving your work',
          'Configuration changes live in RAM and vanish on reboot until you copy running-config startup-config. The classic beginner disaster is configuring a switch perfectly, rebooting it, and losing everything. Also learn ? context help and Tab completion - IOS will tell you what is legal at every position.'
        ),
      },
      {
        title: 'Basic Switch and Router Configuration',
        slug: 'cisco-basic-configuration',
        description: 'Hostnames, passwords, VLANs, trunk ports, router interfaces and DHCP pools.',
        estimatedMinutes: 12,
        xpReward: 60,
        content: content(
          'This lesson walks through the configuration sequence for a fresh switch and router - the muscle memory of every network engineer.',
          '## Securing and naming a switch',
          'From global config: hostname SW1 sets the name. enable secret class sets the privileged password (hashed). line console 0 followed by password cisco and login protects the console. service password-encryption prevents passwords from being read in the config listing.',
          '## Creating VLANs and assigning ports',
          'vlan 10 / name SALES creates the VLAN. On an access port: interface fa0/1, switchport mode access, switchport access vlan 10. For a trunk: switchport mode trunk (and on some models switchport trunk allow vlan 10,20 to limit which VLANs ride it).',
          '## Router basics and DHCP',
          'interface g0/0, ip address 192.168.1.1 255.255.255.0, no shutdown - note that router interfaces are administratively down by default, and forgetting no shutdown is a rite of passage. A DHCP pool: ip dhcp pool LAN10, network 192.168.10.0 255.255.255.0, default-router 192.168.10.1, dns-server 8.8.8.8. Verify with show ip dhcp binding, and remember to exclude static ranges with ip dhcp excluded-address first.'
        ),
      },
    ],
  },
];

const ACHIEVEMENTS = [
  {
    title: 'First Steps',
    description: 'Complete your first lesson.',
    icon: 'Zap',
    type: 'LESSONS_COMPLETED',
    target: 1,
    xpReward: 25,
    rewardTitle: 'Signal Starter',
  },
  {
    title: 'Networking Rookie',
    description: 'Complete 5 networking lessons.',
    icon: 'BookOpen',
    type: 'LESSONS_COMPLETED',
    target: 5,
    xpReward: 50,
    rewardTitle: 'Packet Scout',
  },
  {
    title: 'Network Explorer',
    description: 'Complete 10 networking lessons.',
    icon: 'Map',
    type: 'LESSONS_COMPLETED',
    target: 10,
    xpReward: 100,
    rewardTitle: 'Route Wanderer',
  },
  {
    title: 'Knowledge Builder',
    description: 'Earn 500 XP.',
    icon: 'GraduationCap',
    type: 'XP_EARNED',
    target: 500,
    xpReward: 100,
    rewardTitle: 'Knowledge Squire',
  },
  {
    title: 'XP Hunter',
    description: 'Earn 1,000 XP.',
    icon: 'Flame',
    type: 'XP_EARNED',
    target: 1000,
    xpReward: 200,
    rewardTitle: 'XP Reaper',
  },
  {
    title: 'Rising Network Engineer',
    description: 'Reach Level 5.',
    icon: 'TrendingUp',
    type: 'LEVEL_REACHED',
    target: 5,
    xpReward: 150,
    rewardTitle: 'Rising Engineer',
  },
  {
    title: 'Dedicated Learner',
    description: 'Complete 25 lessons.',
    icon: 'Medal',
    type: 'LESSONS_COMPLETED',
    target: 25,
    xpReward: 300,
    rewardTitle: 'Iron Willed Scholar',
  },
  {
    title: 'Networking Master',
    description: 'Complete 50 lessons.',
    icon: 'Award',
    type: 'LESSONS_COMPLETED',
    target: 50,
    xpReward: 500,
    rewardTitle: 'Grand Network Master',
  },
  {
    title: 'Welcome Back',
    description: 'Log in 5 times.',
    icon: 'LogIn',
    type: 'LOGINS',
    target: 5,
    xpReward: 30,
    rewardTitle: 'Familiar Face',
  },
  {
    title: 'Committed Learner',
    description: 'Log in 25 times.',
    icon: 'LogIn',
    type: 'LOGINS',
    target: 25,
    xpReward: 100,
    rewardTitle: 'Ever Present',
  },
  {
    title: 'Heating Up',
    description: 'Reach a 3-day login streak.',
    icon: 'CalendarCheck',
    type: 'LOGIN_STREAK',
    target: 3,
    xpReward: 50,
    rewardTitle: 'Streak Starter',
  },
  {
    title: 'Unstoppable',
    description: 'Reach a 7-day login streak.',
    icon: 'Flame',
    type: 'LOGIN_STREAK',
    target: 7,
    xpReward: 150,
    rewardTitle: 'Streak Master',
  },
  {
    title: 'Quiz Apprentice',
    description: 'Complete 3 quizzes.',
    icon: 'Target',
    type: 'QUIZZES_COMPLETED',
    target: 3,
    xpReward: 60,
    rewardTitle: 'Quiz Slayer',
  },
  {
    title: 'Quiz Champion',
    description: 'Complete 10 quizzes.',
    icon: 'Trophy',
    type: 'QUIZZES_COMPLETED',
    target: 10,
    xpReward: 150,
    rewardTitle: 'Brainiac',
  },
  {
    title: 'Flawless Victory',
    description: 'Score 100% on any quiz.',
    icon: 'Star',
    type: 'QUIZ_SCORE',
    target: 100,
    xpReward: 120,
    rewardTitle: 'Flawless',
  },
  {
    title: 'Double Digits',
    description: 'Reach Level 10.',
    icon: 'Crown',
    type: 'LEVEL_REACHED',
    target: 10,
    xpReward: 400,
    rewardTitle: 'Double Digits',
  },
];

const QUIZZES = [
  {
    title: 'Networking Fundamentals Quiz',
    description: 'Test the basics: devices, network types and performance terms.',
    topicSlug: 'networking-fundamentals',
    xpReward: 60,
    passingScore: 60,
    questions: [
      {
        question: 'Which device learns MAC addresses and forwards frames only to the correct port?',
        options: ['Hub', 'Switch', 'Router', 'Firewall'],
        correctIndex: 1,
      },
      {
        question: 'What does bandwidth measure?',
        options: [
          'The delay of a connection',
          'The theoretical capacity of a link',
          'The number of devices on a network',
          'The reliability of TCP',
        ],
        correctIndex: 1,
      },
      {
        question: 'Which network type typically covers a single building?',
        options: ['WAN', 'MAN', 'LAN', 'PAN'],
        correctIndex: 2,
      },
      {
        question: 'High latency primarily affects which aspect of a connection?',
        options: ['Download size limits', 'IP address assignment', 'Responsiveness', 'Encryption strength'],
        correctIndex: 2,
      },
      {
        question: 'Which device connects different networks together and forwards packets between them?',
        options: ['Switch', 'Hub', 'Access point', 'Router'],
        correctIndex: 3,
      },
    ],
  },
  {
    title: 'TCP/IP Essentials Quiz',
    description: 'Transport protocols, handshakes and reliability.',
    topicSlug: 'tcp-ip',
    xpReward: 80,
    passingScore: 60,
    questions: [
      {
        question: 'Which sequence describes the TCP three-way handshake?',
        options: ['SYN, ACK, FIN', 'SYN, SYN-ACK, ACK', 'ACK, SYN, ACK', 'FIN, FIN, ACK'],
        correctIndex: 1,
      },
      {
        question: 'Which protocol would a live voice call most likely use?',
        options: ['UDP', 'TCP', 'ICMP', 'ARP'],
        correctIndex: 0,
      },
      {
        question: 'What does TCP do when a segment is lost in transit?',
        options: [
          'Ignores it',
          'Retransmits it',
          'Resets the connection',
          'Converts it to UDP',
        ],
        correctIndex: 1,
      },
      {
        question: 'Why does DNS commonly use UDP?',
        options: [
          'UDP encrypts queries by default',
          'A fast single query beats the overhead of a handshake',
          'DNS requires guaranteed delivery',
          'UDP supports larger packets than TCP',
        ],
        correctIndex: 1,
      },
    ],
  },
];

async function upsertUser(seed: SeedUser): Promise<void> {
  const existing = await User.findOne({ email: seed.email }).select('+password');
  if (existing) {
    existing.username = seed.username;
    existing.role = seed.role;
    existing.xp = seed.xp;
    existing.level = calculateLevel(seed.xp);
    await existing.save();
    return;
  }
  await User.create({
    username: seed.username,
    email: seed.email,
    password: seed.password,
    role: seed.role,
    xp: seed.xp,
    level: calculateLevel(seed.xp),
  });
}

async function main(): Promise<void> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI is not defined. Set it in backend/.env before seeding.');
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log('MongoDB connected successfully.');
  console.log('Seeding NetLearn data...');

  for (const seed of USERS) {
    await upsertUser(seed);
  }
  console.log(`Users: ${USERS.length} processed.`);

  for (const achievement of ACHIEVEMENTS) {
    await Achievement.updateOne(
      { title: achievement.title },
      { $set: { ...achievement, isActive: true } },
      { upsert: true }
    );
  }
  console.log(`Achievements: ${ACHIEVEMENTS.length} processed.`);

  let lessonCount = 0;

  for (const topicSeed of TOPICS) {
    const topic = await Topic.findOneAndUpdate(
      { slug: topicSeed.slug },
      {
        $set: {
          title: topicSeed.title,
          description: topicSeed.description,
          icon: topicSeed.icon,
          order: topicSeed.order,
          published: true,
        },
      },
      { upsert: true, new: true }
    );

    for (let index = 0; index < topicSeed.lessons.length; index += 1) {
      const lessonSeed = topicSeed.lessons[index];
      await Lesson.updateOne(
        { slug: lessonSeed.slug },
        {
          $set: {
            topic: topic._id,
            title: lessonSeed.title,
            description: lessonSeed.description,
            content: lessonSeed.content,
            order: index + 1,
            estimatedMinutes: lessonSeed.estimatedMinutes,
            xpReward: lessonSeed.xpReward,
            published: true,
          },
        },
        { upsert: true }
      );
      lessonCount += 1;
    }
  }
  console.log(`Topics: ${TOPICS.length} processed, lessons: ${lessonCount} processed.`);

  for (const quizSeed of QUIZZES) {
    const topic = await Topic.findOne({ slug: quizSeed.topicSlug });
    const questions = quizSeed.questions.map((question, index) => ({
      ...question,
      order: index + 1,
    }));

    await Quiz.updateOne(
      { title: quizSeed.title },
      {
        $set: {
          topic: topic?._id,
          title: quizSeed.title,
          description: quizSeed.description,
          questions,
          xpReward: quizSeed.xpReward,
          passingScore: quizSeed.passingScore,
          published: true,
        },
      },
      { upsert: true }
    );
  }
  console.log(`Quizzes: ${QUIZZES.length} processed.`);

  console.log('');
  console.log('Seed completed successfully.');
  console.log('Admin login:    admin@netlearn.io / Admin123!');
  console.log('Demo user login: alex@example.com / Demo123!');

  await mongoose.disconnect();
}

main().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
