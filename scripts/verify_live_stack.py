import asyncio
import time
import httpx
import asyncpg
import redis


def main():
    print("=== 1. Checking API Health Endpoint ===")
    res = httpx.get("http://127.0.0.1:8000/api/v1/health")
    print(f"Health response code: {res.status_code}")
    print(f"Health payload: {res.json()}")
    assert res.status_code == 200

    print("\n=== 2. Submitting Generation Job via POST ===")
    payload = {
        "prompt": "A futuristic cyberpunk city with neon reflections, 8k render",
        "width": 512,
        "height": 512,
        "steps": 20,
        "seed": 42,
        "num_images": 2,
    }
    submit_res = httpx.post("http://127.0.0.1:8000/api/v1/generations", json=payload)
    print(f"Submit status code (expect 202): {submit_res.status_code}")
    job = submit_res.json()
    job_id = job["id"]
    print(f"Submitted Job ID: {job_id}, Initial Status: {job['status']}")
    assert submit_res.status_code == 202

    print("\n=== 3. Polling Job Until Worker Completes ===")
    for attempt in range(10):
        time.sleep(1)
        poll_res = httpx.get(f"http://127.0.0.1:8000/api/v1/generations/{job_id}")
        poll_job = poll_res.json()
        print(f"Attempt #{attempt + 1}: status = {poll_job['status']}")
        if poll_job["status"] == "done":
            print(f"Job completed successfully!")
            print(f"Generated Image URLs: {poll_job['image_urls']}")
            break
        elif poll_job["status"] == "failed":
            print(f"Job failed with error: {poll_job.get('error')}")
            break
    else:
        raise TimeoutError("Job did not complete within timeout")

    print("\n=== 4. Confirming Row in PostgreSQL Database ===")
    async def check_pg():
        conn = await asyncpg.connect("postgresql://postgres:postgres@127.0.0.1:5432/imagegen")
        row = await conn.fetchrow(
            "SELECT id, status, prompt, num_images, image_urls, created_at, finished_at FROM jobs WHERE id = $1",
            job_id,
        )
        await conn.close()
        return row

    row = asyncio.run(check_pg())
    print(f"PostgreSQL row found: ID={row['id']}, Status={row['status']}, NumImages={row['num_images']}")
    assert str(row["id"]) == job_id
    assert str(row["status"]).lower() == "done"

    print("\n=== 5. Confirming Cache and Queue Activity in Redis ===")
    r = redis.Redis(host="127.0.0.1", port=6379, decode_responses=True)
    keys = r.keys("*")
    print(f"Redis keys recorded: {keys}")
    has_cache = any(k.startswith("gen_cache:") for k in keys)
    print(f"Cache key present in Redis: {has_cache}")
    assert has_cache

    print("\n=== 6. Testing Deterministic Cache Hit on Re-Submission ===")
    cache_hit_res = httpx.post("http://127.0.0.1:8000/api/v1/generations", json=payload)
    print(f"Re-submission status: {cache_hit_res.status_code}")
    cache_job = cache_hit_res.json()
    print(f"Re-submission initial status (expect instant 'done'): {cache_job['status']}")
    assert cache_job["status"] == "done"
    assert cache_job["image_urls"] == poll_job["image_urls"]

    print("\n=== 7. Checking Paginated History Endpoint ===")
    history_res = httpx.get("http://127.0.0.1:8000/api/v1/generations?limit=10&offset=0")
    print(f"History status code: {history_res.status_code}")
    history_data = history_res.json()
    print(f"Total jobs in history: {history_data['total']}, items retrieved: {len(history_data['items'])}")
    assert history_data["total"] >= 2

    print("\nALL STACK VERIFICATIONS PASSED SUCCESSFULLY!")


if __name__ == "__main__":
    main()
