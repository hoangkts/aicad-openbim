import json
from typing import List, Dict, Any

class ResultFormatter:
    """
    Formats rule evaluation issues into standard output structures.
    """
    @staticmethod
    def to_dict(issues: List[Dict]) -> Dict[str, Any]:
        return {
            "total_issues": len(issues),
            "critical_count": sum(1 for i in issues if i.get("severity") == "critical"),
            "high_count": sum(1 for i in issues if i.get("severity") == "high"),
            "medium_count": sum(1 for i in issues if i.get("severity") == "medium"),
            "low_count": sum(1 for i in issues if i.get("severity") == "low"),
            "issues": issues
        }

    @staticmethod
    def to_json(issues: List[Dict], pretty: bool = False) -> str:
        data = ResultFormatter.to_dict(issues)
        if pretty:
            return json.dumps(data, indent=2)
        return json.dumps(data)

    @staticmethod
    def to_bcf_topics(issues: List[Dict]) -> List[Dict]:
        """
        Transforms internal issues to a BCF-like dictionary structure.
        """
        topics = []
        for issue in issues:
            topics.append({
                "title": f"[{issue.get('rule_id')}] Rule Violation",
                "description": issue.get("message"),
                "topic_type": "Issue",
                "topic_status": "Open",
                "priority": issue.get("severity", "medium").capitalize(),
                "viewpoints": [], # Viewpoints can be added later
                "related_elements": [issue.get("entity_guid")] if issue.get("entity_guid") else []
            })
        return topics
