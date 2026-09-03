export interface Topic {
  id: string;
  title: string;
  slug: string;
  description: string;
  icon: string;
  order: number;
  published: boolean;
}

export interface TopicWithProgress extends Topic {
  lessonCount: number;
  completedLessons: number;
  completionPercent: number;
}

export interface AdminTopic extends Topic {
  lessonCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface TopicInput {
  title: string;
  description: string;
  icon: string;
  order: number;
  published: boolean;
}

export interface TopicsResponse {
  topics: TopicWithProgress[];
}

export interface AdminTopicsResponse {
  topics: AdminTopic[];
}

export interface TopicResponse {
  topic: Topic;
  lessons: import('./lesson').LessonListItem[];
}
