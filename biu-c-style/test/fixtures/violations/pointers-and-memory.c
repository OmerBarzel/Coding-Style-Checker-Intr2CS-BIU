/*****************
 * Name: Test
 * ID: 1
 * Assignment: fixture
 *****************/
#include <stdio.h>
#include <stdlib.h>

#define SIZE 10

struct Node
{
    int value;
    struct Node *next;
};

/* Returns the value of the first node */
int firstValue(struct Node *head);
/* Finds a node with the value, or NULL */
struct Node *findNode(struct Node *head, int value);

int main(void)
{
    int *numbers = malloc(SIZE * sizeof(int));
    char *text = malloc(40); //>> 3.0.2
    int *wrong = malloc(SIZE * 4); //>> 3.0.2
    int *zeroed = calloc(SIZE, sizeof(int));
    char *name = malloc(SIZE);
    int *empty = 0; //>> 3.0.4
    int *proper = NULL;
    struct Node *head = NULL;
    if (numbers == 0) //>> 3.0.4
    {
        return 1;
    }
    if (0 != text) //>> 3.0.4
    {
        text = 0; //>> 3.0.4
    }
    if (head->next == 0) //>> 3.0.4
    {
        head->next = 0; //>> 3.0.4
    }
    if (*numbers == 0)
    {
        numbers[0] = 0;
    }
    if (proper == NULL && wrong != NULL)
    {
        proper = zeroed;
    }
    printf("%d %s\n", firstValue(findNode(head, 1)), name);
    free(empty);
    return 0;
}

int firstValue(struct Node *head)
{
    if (head == 0) //>> 3.0.4
    {
        return 0;
    }
    return head->value;
}

struct Node *findNode(struct Node *head, int value)
{
    while (head != NULL)
    {
        if (head->value == value)
        {
            return head;
        }
        head = head->next;
    }
    return 0; //>> 3.0.4
}
