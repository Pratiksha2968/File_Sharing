"""
Mock Database Services
- MockMongoDB: simulates MongoDB document storage (use pymongo for real)
- MockNeo4j: simulates Neo4j graph storage (use neo4j driver for real)
- MockS3: simulates AWS S3 file storage (use boto3 for real)
"""
import uuid
from datetime import datetime
from typing import Dict, List, Optional, Any


class MockMongoDB:
    """
    Simulates MongoDB. Replace with:
        from pymongo import MongoClient
        client = MongoClient("mongodb://localhost:27017")
        db = client["smart_files"]
    """
    def __init__(self):
        self.files: Dict[str, dict] = {}
        self.access_logs: List[dict] = []

    def insert_file(self, file_doc: dict) -> str:
        fid = file_doc.get("file_id", str(uuid.uuid4()))
        file_doc["file_id"] = fid
        file_doc["created_at"] = datetime.utcnow().isoformat()
        self.files[fid] = file_doc
        return fid

    def get_file(self, file_id: str) -> Optional[dict]:
        return self.files.get(file_id)

    def get_all_files(self) -> List[dict]:
        return list(self.files.values())

    def update_file(self, file_id: str, update: dict):
        if file_id in self.files:
            self.files[file_id].update(update)

    def log_access(self, file_id: str, user_id: str):
        self.access_logs.append({
            "file_id": file_id,
            "user_id": user_id,
            "timestamp": datetime.utcnow().isoformat()
        })

    def get_access_logs(self, file_id: str) -> List[dict]:
        return [log for log in self.access_logs if log["file_id"] == file_id]


class MockNeo4j:
    """
    Simulates Neo4j graph. Replace with:
        from neo4j import GraphDatabase
        driver = GraphDatabase.driver("bolt://localhost:7687", auth=("neo4j", "password"))
    Graph schema:
        (:File {id, name}) -[:HAS_TOPIC]-> (:Topic {name})
        (:Topic) -[:RELATED_FILE]-> (:File)
        (:File) -[:SIMILAR_TO {score}]-> (:File)
    """
    def __init__(self):
        self.nodes: Dict[str, dict] = {}       # id -> {type, properties}
        self.edges: List[dict] = []             # {from, to, relation, properties}

    def add_file_node(self, file_id: str, name: str):
        self.nodes[file_id] = {"type": "File", "name": name, "id": file_id}

    def add_topic_node(self, topic: str):
        tid = f"topic_{topic.lower().replace(' ', '_')}"
        self.nodes[tid] = {"type": "Topic", "name": topic, "id": tid}
        return tid

    def link_file_to_topic(self, file_id: str, topic: str):
        tid = self.add_topic_node(topic)
        self.edges.append({"from": file_id, "to": tid, "relation": "HAS_TOPIC"})

    def link_similar_files(self, file_id_a: str, file_id_b: str, score: float):
        self.edges.append({
            "from": file_id_a,
            "to": file_id_b,
            "relation": "SIMILAR_TO",
            "properties": {"score": score}
        })

    def get_related_files(self, file_id: str) -> List[dict]:
        related = []
        for edge in self.edges:
            if edge["relation"] == "SIMILAR_TO":
                if edge["from"] == file_id:
                    related.append({"file_id": edge["to"], "score": edge["properties"]["score"]})
                elif edge["to"] == file_id:
                    related.append({"file_id": edge["from"], "score": edge["properties"]["score"]})
        return related

    def get_topics_for_file(self, file_id: str) -> List[str]:
        topics = []
        for edge in self.edges:
            if edge["from"] == file_id and edge["relation"] == "HAS_TOPIC":
                node = self.nodes.get(edge["to"], {})
                topics.append(node.get("name", ""))
        return topics

    def get_graph_snapshot(self) -> dict:
        return {"nodes": list(self.nodes.values()), "edges": self.edges}


class MockS3:
    """
    Simulates AWS S3. Replace with:
        import boto3
        s3 = boto3.client('s3', region_name='us-east-1')
        s3.upload_fileobj(file, bucket, key)
    """
    def __init__(self):
        self.buckets: Dict[str, Dict[str, bytes]] = {"smart-files-bucket": {}}

    def upload_file(self, file_bytes: bytes, bucket: str, key: str) -> str:
        if bucket not in self.buckets:
            self.buckets[bucket] = {}
        self.buckets[bucket][key] = file_bytes
        return f"s3://{bucket}/{key}"

    def get_file(self, bucket: str, key: str) -> Optional[bytes]:
        return self.buckets.get(bucket, {}).get(key)

    def list_files(self, bucket: str) -> List[str]:
        return list(self.buckets.get(bucket, {}).keys())

    def delete_file(self, bucket: str, key: str):
        if bucket in self.buckets and key in self.buckets[bucket]:
            del self.buckets[bucket][key]


# Singleton instances (shared across the app)
mongo_db = MockMongoDB()
neo4j_db = MockNeo4j()
s3_storage = MockS3()
