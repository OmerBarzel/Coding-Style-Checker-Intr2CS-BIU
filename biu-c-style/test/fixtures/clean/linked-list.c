/*****************
 * Name: Dana Levi
 * ID: 123456789
 * Assignment: ex7
 *****************/
#include <stdio.h>
#include <stdlib.h>

#define MAX_NAME 20

typedef struct Node
{
    int value;
    struct Node *next;
} Node;

typedef enum
{
    ADD,
    REMOVE,
    PRINT
} Command;

/* Creates a node, or returns NULL if there is no memory */
Node *createNode(int value);
/* Adds a node at the start of the list */
Node *addFirst(Node *head, int value);
/* Frees every node of the list */
void freeList(Node *head);
/* Counts the nodes in the list */
int countNodes(const Node *head);
/* Tells whether the list has no nodes */
int isEmpty(const Node *head);

int main(void)
{
    Node *head = NULL;
    Command command = ADD;
    char name[MAX_NAME];
    int value = 0;
    int length = 0;
    name[0] = '\0';
    switch (command)
    {
        case ADD:
            head = addFirst(head, value);
            break;
        case REMOVE:
            head = NULL;
            break;
        default:
            break;
    }
    length = countNodes(head);
    if (isEmpty(head))
    {
        printf("empty %s\n", name);
    }
    printf("%d\n", length);
    freeList(head);
    return 0;
}

Node *createNode(int value)
{
    Node *node = malloc(sizeof(Node));
    if (node == NULL)
    {
        return NULL;
    }
    node->value = value;
    node->next = NULL;
    return node;
}

Node *addFirst(Node *head, int value)
{
    Node *node = createNode(value);
    if (node == NULL)
    {
        return head;
    }
    node->next = head;
    return node;
}

void freeList(Node *head)
{
    while (head != NULL)
    {
        Node *next = head->next;
        free(head);
        head = next;
    }
}

int countNodes(const Node *head)
{
    int count = 0;
    while (head != NULL)
    {
        count++;
        head = head->next;
    }
    return count;
}

int isEmpty(const Node *head)
{
    return head == NULL;
}
